import { describe, expect, it } from 'vitest';
import { changedFields } from './changes';

describe('changedFields', () => {
  it('returns only the fields that changed', () => {
    expect(changedFields({ title: 'A', price: 10, level: 'BEGINNER' }, { title: 'B', price: 10, level: 'BEGINNER' })).toEqual({ title: 'B' });
  });

  it('returns nothing when nothing changed', () => {
    expect(changedFields({ title: 'A', isFree: false }, { title: 'A', isFree: false })).toEqual({});
  });

  it('treats a missing optional value and an empty form field as equal', () => {
    expect(changedFields<{ shortDescription?: string }>({}, { shortDescription: '' })).toEqual({});
    expect(changedFields<{ shortDescription?: string | null }>({ shortDescription: null }, { shortDescription: '' })).toEqual({});
  });

  it('reports clearing a value and boolean flips', () => {
    expect(changedFields({ shortDescription: 'old', isFree: false }, { shortDescription: '', isFree: true })).toEqual({ shortDescription: '', isFree: true });
  });

  it('compares numbers by value, including zero', () => {
    expect(changedFields({ price: 0 }, { price: 0 })).toEqual({});
    expect(changedFields({ price: 499 }, { price: 0 })).toEqual({ price: 0 });
  });
});
