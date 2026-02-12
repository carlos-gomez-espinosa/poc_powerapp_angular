import type { Routes } from '@angular/router';

export const contactsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./contact-list/contact-list').then((m) => m.ContactList),
  },
];
