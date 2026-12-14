import { describe, expect, it } from 'vitest';
import { computeScore } from './services/score/score.service';

describe('computeScore', () => {
  it('gives 100 for a dark sky, no clouds and no moon', () => expect(computeScore(1, 0, 0)).toBe(100));
  it('gives 0 for a city sky, full clouds and a full moon', () => expect(computeScore(9, 100, 1)).toBe(0));
  it('gives 50 for Bortle 5, 50% clouds and a half moon', () => expect(computeScore(5, 50, 0.5)).toBe(50));
  it('weighs clouds at 40%', () => expect(computeScore(1, 100, 0)).toBe(60));
});
