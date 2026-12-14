// Copy this file to environment.ts and fill in the values.
// environment.ts is not committed (see .gitignore).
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
    // ArcGIS Developers API key with access to the private items below
    // (query on all three layers, editing on Locuri_Observare and Observatii, routing).
    // Leave it empty to sign in with an ArcGIS Online account instead (demo fallback).
    apiKey: '',
    layers: {
      lightPollution: '', // Feature Service URL of Poluare_Luminoasa
      observationSpots: '', // Feature Service URL of Locuri_Observare
      observations: '', // Feature Service URL of Observatii
    },
  },
};
