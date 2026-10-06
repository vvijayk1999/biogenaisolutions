/**
 * Which parts of the content get translated.
 *
 * Everything that is a non-empty string is translated, except the fields
 * below. Those are copied from English as-is: they are file paths, links,
 * icon and block-type names, numbers, or names that stay in English in every
 * language (the published paper titles and their author lines).
 */
const PROTECTED_KEYS = new Set(['type', 'icon', 'bgImage', 'url', 'value', 'initials']);

const PROTECTED_PATHS = [
  /^research\.series\.title$/,
  /^research\.papers\.\d+\.(title|credit)$/,
];

export function isProtected(path) {
  const key = path[path.length - 1];
  if (PROTECTED_KEYS.has(key)) return true;
  const dotted = path.join('.');
  return PROTECTED_PATHS.some((re) => re.test(dotted));
}

/** Every string leaf of `value` as { path: [...keys], text }. */
export function leaves(value, path = []) {
  if (typeof value === 'string') return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, [...path, i]));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => leaves(v, [...path, k]));
  }
  return [];
}

export function getPath(obj, path) {
  return path.reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/**
 * Rebuild `target` with exactly the shape of `source` (the English content):
 * keys and array items English no longer has are dropped, new ones appear.
 * `pick(path, sourceValue)` supplies each string leaf.
 */
export function reshape(source, pick, path = []) {
  if (typeof source === 'string') return pick(path, source);
  if (Array.isArray(source)) return source.map((v, i) => reshape(v, pick, [...path, i]));
  if (source && typeof source === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(source)) out[k] = reshape(v, pick, [...path, k]);
    return out;
  }
  return source;
}
