import type { Routes } from '@angular/router';
import { MsalGuard } from '@azure/msal-angular';
import { MainLayout } from './layout/main-layout/main-layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: 'contacts',
        canActivate: [MsalGuard],
        loadChildren: () =>
          import('./features/contacts/contacts.routes').then((m) => m.contactsRoutes),
      },
      {
        path: 'login-failed',
        loadComponent: () =>
          import('./features/contacts/login-failed').then((m) => m.LoginFailed),
      },
      {
        path: '',
        redirectTo: 'contacts',
        pathMatch: 'full',
      },
    ],
  },
];
