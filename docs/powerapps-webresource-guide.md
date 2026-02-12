# Angular SPA como Web Resource en PowerApps (Dataverse)

Guia para desplegar una Angular SPA con MSAL como web resource en Dynamics 365 / Power Apps.

## Problemas y soluciones

### 1. Rutas 404 — Hash Routing

**Problema**: Dataverse no tiene servidor para reescribir URLs. `/contacts` da 404.

**Solucion**: Hash routing condicional (`/#/contacts`).

```typescript
// angular.json > configurations > webresource
"baseHref": "./"   // CRITICO: "./" no "/" — los assets resuelven relativo a index.html

// app.config.ts
import { withHashLocation } from '@angular/router';
provideRouter(routes, ...(environment.webResource ? [withHashLocation()] : []))
```

### 2. Asset paths 404

**Problema**: Con `baseHref: "/"`, los JS/CSS resuelven desde la raiz (`/main.js`) en vez de desde el directorio del web resource (`/WebResources/errea_/contactsapp/main.js`).

**Solucion**: `baseHref: "./"` en angular.json para la config webresource.

### 3. Autenticacion MSAL — Usar Redirect (no Popup)

**Problema**: Popup no funciona bien en contexto de web resource:
- `ssoSilent()` falla si hay multiples cuentas Azure AD (AADSTS16000) y no hay `loginHint`
- `loginPopup()` se bloquea por popup blockers si no viene de un gesto de usuario
- El popup necesita BroadcastChannel (MSAL v5) para comunicar con el parent — requiere MSAL cargado en el popup

**Solucion**: Usar `InteractionType.Redirect` siempre. Es pagina completa (no iframe), asi que redirect funciona.

```typescript
// msal.config.ts — InteractionType.Redirect para guard e interceptor
interactionType: InteractionType.Redirect
```

### 4. handleRedirectPromise ANTES del router

**Problema**: Despues del login redirect, Azure AD devuelve `index.html#code=AUTH_CODE`. El router de Angular (hash routing) procesa el hash como ruta y falla.

**Solucion**: Llamar `handleRedirectPromise()` en APP_INITIALIZER (antes de que el router arranque).

```typescript
// app.config.ts
{
  provide: APP_INITIALIZER,
  useFactory: (msalInstance: IPublicClientApplication) => async () => {
    await msalInstance.initialize();
    const redirectResult = await msalInstance
      .handleRedirectPromise({ navigateToLoginRequestUrl: false })
      .catch(() => null);
    if (redirectResult?.account) {
      msalInstance.setActiveAccount(redirectResult.account);
      return;
    }
    const accounts = msalInstance.getAllAccounts();
    if (accounts.length > 0) {
      msalInstance.setActiveAccount(accounts[0]);
    }
  },
  deps: [MSAL_INSTANCE],
  multi: true,
}
```

**`navigateToLoginRequestUrl: false`** es CRITICO: sin esto, MSAL navega a `.../contactsapp/` (sin index.html) despues del login, y Dataverse devuelve 404 porque no sirve documentos por defecto.

### 5. handleRedirectObservable en App root

**Problema**: Sin llamar `handleRedirectObservable()`, `MsalBroadcastService.inProgress$` nunca emite `InteractionStatus.None`, y el MsalGuard + AuthService se quedan bloqueados esperando.

**Solucion**: Llamarlo siempre en el root component, con error handler:

```typescript
// app.ts
ngOnInit(): void {
  this.msalService.handleRedirectObservable().subscribe({
    error: () => {}, // no-op: el redirect ya se proceso en APP_INITIALIZER
  });
}
```

### 6. Iframe de ssoSilent bootstrappea Angular

**Problema**: Si se usa `ssoSilent()`, MSAL crea un iframe oculto que carga `index.html`. Angular bootstrappea dentro del iframe innecesariamente, causando errores.

**Solucion**: Detectar contexto iframe en `main.ts` y no bootstrappear:

```typescript
// main.ts
if (environment.webResource && window !== window.parent) {
  // noop — parent MSAL instance reads our URL for the silent auth response
} else {
  bootstrapApplication(App, appConfig).catch((err) => console.error(err));
}
```

### 7. redirectUri dinamico

**Problema**: La URL del web resource es dinamica (depende del org).

**Solucion**: Calcular en runtime:

```typescript
// environment.webresource.ts
redirectUri: window.location.origin + window.location.pathname
```

Y registrar esta URL exacta en Azure AD App Registration como Redirect URI tipo **SPA**.

## Environments

```typescript
// environment.ts (dev)
{ production: false, webResource: false, msalConfig: { auth: { redirectUri: 'http://localhost:4200' } } }

// environment.prod.ts (Azure Static Web Apps)
{ production: true, webResource: false, msalConfig: { auth: { redirectUri: 'https://...' } } }

// environment.webresource.ts (Dataverse)
{ production: true, webResource: true, msalConfig: { auth: { redirectUri: window.location.origin + window.location.pathname } } }
```

## angular.json — config webresource

```json
"webresource": {
  "outputHashing": "none",
  "baseHref": "./",
  "fileReplacements": [{
    "replace": "src/environments/environment.ts",
    "with": "src/environments/environment.webresource.ts"
  }]
}
```

- `outputHashing: "none"` — los web resources de Dataverse no soportan hashes en nombres de archivo
- `baseHref: "./"` — assets relativos al directorio del web resource

## Azure AD App Registration

Redirect URIs necesarias (tipo SPA):
- `http://localhost:4200` (dev)
- `https://your-static-app.azurestaticapps.net` (prod)
- `https://orgXXX.crmX.dynamics.com/WebResources/prefix_/appname/index.html` (Dataverse)

## Empaquetado

Script PowerShell `scripts/package-solution.ps1` genera un zip de solucion Dataverse importable en make.powerapps.com > Solutions > Import.

```powershell
.\scripts\package-solution.ps1                    # build + empaqueta
.\scripts\package-solution.ps1 -SkipBuild          # solo empaqueta (si ya hiciste ng build)
.\scripts\package-solution.ps1 -Version "1.1.0.0"  # bump version
```

## Errores comunes y significado

| Error | Causa | Solucion |
|-------|-------|----------|
| 404 en JS/CSS | `baseHref: "/"` en vez de `"./"` | Cambiar a `baseHref: "./"` |
| `no_token_request_cache_error` | Hash routing `#/` confunde a MSAL | `handleRedirectPromise()` en APP_INITIALIZER + error handler en `handleRedirectObservable()` |
| `AADSTS16000` multiple identities | `ssoSilent()` sin `loginHint` y multiples cuentas | Usar redirect flow en vez de ssoSilent/popup |
| Popup se queda en blanco | MSAL v5 usa BroadcastChannel, popup no tiene MSAL | Usar redirect flow (no popup) |
| Guard "unable to activate" | `inProgress$` no llega a `None` | Siempre llamar `handleRedirectObservable()` |
| 404 despues del login | MSAL navega a directorio sin `index.html` | `handleRedirectPromise({ navigateToLoginRequestUrl: false })` |
| `NG04002` route not found | Error hash de MSAL (`#error=...`) interpretado como ruta | Limpiar hash o procesar redirect antes del router |
