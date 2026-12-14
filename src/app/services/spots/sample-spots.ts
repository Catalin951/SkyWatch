import { Spot } from '../../models/spot';

/**
 * Test data used while the Locuri_Observare layer is not configured in environment.ts.
 * Coordinates and Bortle classes are approximate.
 */
export const SAMPLE_SPOTS: Spot[] = [
  { id: '1', name: 'Pădurea Băneasa', type: 'pădure', bortle: 7, latitude: 44.515, longitude: 26.085 },
  { id: '2', name: 'Lacul Cernica', type: 'lac', bortle: 6, latitude: 44.42, longitude: 26.27 },
  { id: '3', name: 'Snagov', type: 'lac', bortle: 5, latitude: 44.7, longitude: 26.18 },
  { id: '4', name: 'Ciolpani', type: 'câmp', bortle: 5, latitude: 44.73, longitude: 26.08 },
  { id: '5', name: 'Comana', type: 'pădure', bortle: 4, latitude: 44.17, longitude: 26.14 },
  { id: '6', name: 'Dealu Mare', type: 'deal', bortle: 4, latitude: 45.03, longitude: 26.25 },
  { id: '7', name: 'Dealul Istrița', type: 'deal', bortle: 4, latitude: 45.15, longitude: 26.65 },
  { id: '8', name: 'Balta Ialomiței', type: 'câmp', bortle: 3, latitude: 44.6, longitude: 27.7 },
  { id: '9', name: 'Colți, Munții Buzăului', type: 'munte', bortle: 3, latitude: 45.37, longitude: 26.38 },
  { id: '10', name: 'Vârful Ciucaș', type: 'munte', bortle: 2, latitude: 45.52, longitude: 25.93 },
];
