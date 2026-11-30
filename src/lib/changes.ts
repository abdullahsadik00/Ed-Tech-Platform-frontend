// Missing and empty values compare equal, so an untouched optional field
// (undefined in the API, '' in a form) isn't reported as a change.
const normalise = (v: unknown) => (v === undefined || v === null ? '' : v);

/**
 * The fields of `next` whose values differ from `prev` (shallow comparison).
 * Edit forms send only these, so saving one field never rewrites the others
 * with stale values (for example, if someone else edited them in the meantime).
 */
export function changedFields<T extends Record<string, unknown>>(prev: Partial<T>, next: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (!Object.is(normalise(prev[key]), normalise(next[key]))) out[key] = next[key];
  }
  return out;
}
