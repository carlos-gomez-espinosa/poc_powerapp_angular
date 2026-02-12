export const environment = {
  production: true,
  webResource: false,
  msalConfig: {
    auth: {
      clientId: '882eb0be-9b7a-461c-9bea-93d50dfb1f07',
      authority: 'https://login.microsoftonline.com/aaa0edf7-57d3-4da4-ad26-b838ca9c8887',
      redirectUri: 'https://zealous-plant-09b49d303.4.azurestaticapps.net',
    },
  },
  dataverse: {
    baseUrl: 'https://orgb19628c5.crm4.dynamics.com/',
    apiVersion: 'v9.2',
  },
  scopes: ['https://orgb19628c5.crm4.dynamics.com/.default'],
};
