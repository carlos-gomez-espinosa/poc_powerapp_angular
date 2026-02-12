export const environment = {
  production: true,
  webResource: true,
  msalConfig: {
    auth: {
      clientId: '882eb0be-9b7a-461c-9bea-93d50dfb1f07',
      authority: 'https://login.microsoftonline.com/aaa0edf7-57d3-4da4-ad26-b838ca9c8887',
      redirectUri: window.location.origin + window.location.pathname,
    },
  },
  dataverse: {
    baseUrl: 'https://orgb19628c5.crm4.dynamics.com/',
    apiVersion: 'v9.2',
  },
  scopes: ['https://orgb19628c5.crm4.dynamics.com/.default'],
};
