import { describe, expect, it } from 'vitest';
import { moveItem } from './reorder';

describe('moveItem', () => {
  it('moves an item up or down by one', () => {
    expect(moveItem([1, 2, 3], 1, -1)).toEqual([2, 1, 3]);
    expect(moveItem([1, 2, 3], 1, 1)).toEqual([1, 3, 2]);
  });

  it('returns null at the ends and for bad indexes', () => {
    expect(moveItem([1, 2, 3], 0, -1)).toBeNull();
    expect(moveItem([1, 2, 3], 2, 1)).toBeNull();
    expect(moveItem([1, 2, 3], 5, -1)).toBeNull();
    expect(moveItem([], 0, 1)).toBeNull();
  });

  it('does not modify the input', () => {
    const ids = [1, 2, 3];
    moveItem(ids, 0, 1);
    expect(ids).toEqual([1, 2, 3]);
  });
});
