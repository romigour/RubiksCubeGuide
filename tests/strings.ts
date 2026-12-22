/** Une lettre de notation isolée (R, U, F’, M…), que l'application ne doit jamais montrer. « L’angle » reste permis. */
export const NOTATION = /(^|[\s(«])[RUFLDBMrl]['’2]?(?=$|[\s.,;:!?)»])/;

/** Tous les textes contenus dans un objet, sauf sous les clés ignorées. */
export function allStrings(value: unknown, skip: readonly string[]): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap((v) => allStrings(v, skip));
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([k, v]) => (skip.includes(k) ? [] : allStrings(v, skip)));
  return [];
}
