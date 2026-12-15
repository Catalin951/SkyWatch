import { Spot } from '../models/spot';
import { distanceKm } from '../shared/geo';

/** Bortle classes the admin can pick when approving a spot, with a short description. */
export const BORTLE_CLASSES = [
  { value: 1, label: '1 – cer excelent, complet întunecat' },
  { value: 2, label: '2 – cer întunecat tipic' },
  { value: 3, label: '3 – cer rural' },
  { value: 4, label: '4 – tranziție rural / suburban' },
  { value: 5, label: '5 – suburban' },
  { value: 6, label: '6 – suburban luminos' },
  { value: 7, label: '7 – tranziție suburban / oraș' },
  { value: 8, label: '8 – cer de oraș' },
  { value: 9, label: '9 – centru de oraș' },
] as const;

/** A proposal closer than this to an approved spot is probably a duplicate. */
export const DUPLICATE_DISTANCE_KM = 2;

export interface NearestSpot {
  spot: Spot;
  km: number;
}

/** Closest spot to the given point, so the admin can spot duplicates. */
export function nearestSpot(target: { latitude: number; longitude: number }, spots: Spot[]): NearestSpot | null {
  let best: NearestSpot | null = null;
  for (const spot of spots) {
    const km = distanceKm(target.latitude, target.longitude, spot.latitude, spot.longitude);
    if (!best || km < best.km) {
      best = { spot, km };
    }
  }
  return best;
}

/** A valid Bortle class (1..9) or null, e.g. for the value of the select in the admin page. */
export function toBortle(value: unknown): number | null {
  const bortle = Number(value);
  return Number.isInteger(bortle) && bortle >= 1 && bortle <= 9 ? bortle : null;
}
