import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { environment } from './environments/environment';

// When MSAL's ssoSilent creates a hidden iframe, it loads this page.
// Detect iframe context and skip Angular bootstrap (MSAL reads the URL directly).
if (environment.webResource && window !== window.parent) {
  // noop — parent MSAL instance reads our URL for the silent auth response
} else {
  bootstrapApplication(App, appConfig)
    .catch((err) => console.error(err));
}
