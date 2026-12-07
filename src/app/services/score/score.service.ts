import { Injectable } from '@angular/core';

/**
 * Scorul unui loc (0–100), conform documentației:
 * scor = 0,4·(9−Bortle)/8·100 + 0,4·(100−nori) + 0,2·100·(1−iluminare)
 * T3 (Open-Meteo) și T4 (SunCalc) se completează în M2.
 */
@Injectable({ providedIn: 'root' })
export class ScoreService {
  calculeazaScor(bortle: number, nori: number, iluminare: number): number {
    const scor = 0.4 * ((9 - bortle) / 8) * 100 + 0.4 * (100 - nori) + 0.2 * 100 * (1 - iluminare);
    return Math.round(Math.max(0, Math.min(100, scor)));
  }
}
