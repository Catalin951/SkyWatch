import { describe, expect, it } from 'vitest';
import { SAMPLE_SPOTS } from '../services/spots/sample-spots';
import { distanceKm } from './geo';

describe('distanceKm', () => {
  it('measures Bucharest to Ploiești as about 56 km', () => {
    expect(distanceKm(44.4268, 26.1025, 44.9365, 26.0129)).toBeCloseTo(57, -1);
  });
  it('keeps every sample spot within 150 km of Bucharest', () => {
    for (const spot of SAMPLE_SPOTS) {
      expect(distanceKm(44.4268, 26.1025, spot.latitude, spot.longitude)).toBeLessThanOrEqual(150);
    }
  });
});
