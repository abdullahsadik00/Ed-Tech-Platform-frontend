/**
 * `ids` with the item at `index` moved one step up (-1) or down (+1).
 * Returns null when the move would leave the list, so callers can skip the request.
 */
export function moveItem<T>(ids: readonly T[], index: number, delta: -1 | 1): T[] | null {
  const target = index + delta;
  if (index < 0 || index >= ids.length || target < 0 || target >= ids.length) return null;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
