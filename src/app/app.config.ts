import { ApplicationConfig, APP_INITIALIZER, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withInterceptors,
  HTTP_INTERCEPTORS,
} from '@angular/common/http';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import {
  MSAL_INSTANCE,
  MSAL_GUARD_CONFIG,
  MSAL_INTERCEPTOR_CONFIG,
  MsalService,
  MsalGuard,
  MsalBroadcastService,
  MsalInterceptor,
} from '@azure/msal-angular';
import type { IPublicClientApplication } from '@azure/msal-browser';
import {
  msalInstanceFactory,
  msalGuardConfigFactory,
  msalInterceptorConfigFactory,
} from './core/auth/msal.config';
import { dataverseHeadersInterceptor } from './core/interceptors/dataverse-headers.interceptor';
import { routes } from './app.routes';
import { environment } from '../environments/environment';

const ErreaPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eeeeff',
      100: '#d4d3ff',
      200: '#a8a6ff',
      300: '#7c79ff',
      400: '#514dff',
      500: '#0500FF',
      600: '#0400cc',
      700: '#030099',
      800: '#020066',
      900: '#010033',
      950: '#010020',
    },
    colorScheme: {
      light: {
        primary: {
          color: '#0500FF',
          inverseColor: '#ffffff',
          hoverColor: '#3d3aff',
          activeColor: '#0400cc',
        },
        highlight: {
          background: '#e8e7ff',
          focusBackground: '#d4d3ff',
          color: '#0500FF',
          focusColor: '#0400cc',
        },
        surface: {
          0: '#ffffff',
          50: '#fafbfd',
          100: '#f0f1f3',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
          500: '#6b7280',
          600: '#4b5563',
          700: '#374151',
          800: '#1f2937',
          900: '#111827',
          950: '#030712',
        },
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, ...(environment.webResource ? [withHashLocation()] : [])),
    provideHttpClient(
      withInterceptorsFromDi(),
      withInterceptors([dataverseHeadersInterceptor])
    ),
    providePrimeNG({
      theme: {
        preset: ErreaPreset,
        options: {
          darkModeSelector: '.app-dark',
          cssLayer: {
            name: 'primeng',
            order: 'primeng',
          },
        },
      },
    }),
    // MSAL providers
    {
      provide: MSAL_INSTANCE,
      useFactory: msalInstanceFactory,
    },
    {
      provide: MSAL_GUARD_CONFIG,
      useFactory: msalGuardConfigFactory,
    },
    {
      provide: MSAL_INTERCEPTOR_CONFIG,
      useFactory: msalInterceptorConfigFactory,
    },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: MsalInterceptor,
      multi: true,
    },
    {
      provide: APP_INITIALIZER,
      useFactory: (msalInstance: IPublicClientApplication) => async () => {
        await msalInstance.initialize();
        // Process any pending redirect (auth code in hash) BEFORE the router starts
        const redirectResult = await msalInstance.handleRedirectPromise({ navigateToLoginRequestUrl: false }).catch(() => null);
        if (redirectResult?.account) {
          msalInstance.setActiveAccount(redirectResult.account);
          return;
        }
        // Check for existing cached accounts
        const accounts = msalInstance.getAllAccounts();
        if (accounts.length > 0) {
          msalInstance.setActiveAccount(accounts[0]);
        }
      },
      deps: [MSAL_INSTANCE],
      multi: true,
    },
    MsalService,
    MsalGuard,
    MsalBroadcastService,
  ],
};
