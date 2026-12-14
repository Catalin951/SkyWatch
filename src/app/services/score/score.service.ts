import { Injectable, inject } from '@angular/core';
import { ScoredSpot, Spot } from '../../models/spot';
import { WeatherService } from '../weather/weather.service';
import { moonAt } from './moon';

/** Bortle class assumed when a spot has none: the worst case, so unknown spots never rank first. */
const UNKNOWN_BORTLE = 9;
/** Cloud cover assumed when the forecast does not cover the chosen time. */
const UNKNOWN_CLOUD_COVER = 100;

/**
 * Sky quality score, 0..100, as defined in the project documentation:
 * score = 0.4 · (9 − Bortle) / 8 · 100 + 0.4 · (100 − clouds) + 0.2 · 100 · (1 − moon illumination)
 */
export function computeScore(bortle: number, cloudCover: number, moonIllumination: number): number {
  const score = 0.4 * ((9 - bortle) / 8) * 100 + 0.4 * (100 - cloudCover) + 0.2 * 100 * (1 - moonIllumination);
  return Math.round(Math.max(0, Math.min(100, score)));
}

/** Combines light pollution, cloud forecast and moon into a score for each spot (T4). */
@Injectable({ providedIn: 'root' })
export class ScoreService {
  private readonly weather = inject(WeatherService);

  async scoreSpots(spots: Spot[], date: Date): Promise<ScoredSpot[]> {
    if (spots.length === 0) {
      return [];
    }
    const clouds = await this.weather.getCloudCover(spots, date);
    return spots.map((spot, index) => {
      const cloudCover = clouds.at(index) ?? null;
      const moon = moonAt(date, spot.latitude, spot.longitude);
      const score = computeScore(
        spot.bortle ?? UNKNOWN_BORTLE,
        cloudCover ?? UNKNOWN_CLOUD_COVER,
        moon.effectiveIllumination,
      );
      return { spot, cloudCover, moon, score };
    });
  }
}
