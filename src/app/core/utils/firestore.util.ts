export function sanitizeFirestoreData<T extends object>(data: Partial<T>): Partial<T> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined)
  ) as Partial<T>;
}
