// Copiază acest fișier în environment.ts și completează valorile.
// environment.ts NU se urcă pe GitHub (e în .gitignore).
export const environment = {
  firebase: {
    apiKey: '',
    authDomain: '',
    databaseURL: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
  },
  arcgis: {
    // API key din ArcGIS Developers, cu acces la item-urile private (straturile de mai jos).
    // Gol = acces prin login cu contul ArcGIS (varianta de rezervă pentru demo).
    apiKey: '',
    layers: {
      poluareLuminoasa: '', // URL Feature Service Poluare_Luminoasa
      locuriObservare: '', // URL Feature Service Locuri_Observare
      observatii: '', // URL Feature Service Observatii
    },
  },
};
