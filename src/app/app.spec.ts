import { describe, expect, it } from 'vitest';
import { ScoreService } from './services/score/score.service';

describe('ScoreService', () => {
  const s = new ScoreService();
  it('cer perfect = 100', () => expect(s.calculeazaScor(1, 0, 0)).toBe(100));
  it('cer cel mai prost = 0', () => expect(s.calculeazaScor(9, 100, 1)).toBe(0));
  it('Bortle 5, 50% nori, lună pe jumătate = 50', () => expect(s.calculeazaScor(5, 50, 0.5)).toBe(50));
});
