import { describe, expect, it } from 'vitest';
import { clampScore } from '../common/json';

describe('score helpers', () => {
  it('normalizes scores into the documented 0-100 integer range', () => {
    expect(clampScore(88.7)).toBe(89);
    expect(clampScore(-4)).toBe(0);
    expect(clampScore(130)).toBe(100);
  });
});
