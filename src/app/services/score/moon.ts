import { getMoonIllumination, getMoonPosition } from 'suncalc';
import { MoonInfo } from '../../models/spot';

/** Moon phase and position at a place and time (T4). */
export function moonAt(date: Date, latitude: number, longitude: number): MoonInfo {
  const illumination = getMoonIllumination(date).fraction;
  const altitude = getMoonPosition(date, latitude, longitude).altitude;
  return { illumination, altitude, effectiveIllumination: altitude > 0 ? illumination : 0 };
}
