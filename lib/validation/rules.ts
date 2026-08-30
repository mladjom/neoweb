export function oneOf<T extends string>(
  value: string,
  allowed: readonly T[],
): string | null {
  return allowed.includes(value as T)
    ? null
    : 'invalid';
}