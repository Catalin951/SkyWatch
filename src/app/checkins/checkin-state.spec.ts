import { describe, expect, it } from 'vitest';
import { activeCheckins } from './checkin-state';

describe('activeCheckins', () => {
  it('counts only check-ins that have not expired', () => {
    const now = 1_000;
    const state = activeCheckins(
      { a: { ora_sosire: 1, expira_la: 2_000 }, b: { ora_sosire: 1, expira_la: 500 }, c: { ora_sosire: 1, expira_la: 1_500 } },
      now,
    );
    expect(state.activeCount).toBe(2);
    expect(state.activeUids).toEqual(['a', 'c']);
  });
  it('handles a spot with no check-ins', () => expect(activeCheckins(null).activeCount).toBe(0));
});
