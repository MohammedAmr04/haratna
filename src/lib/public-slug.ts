const PUBLIC_SLUG_PATTERN = /^(?:[A-Za-z0-9_-]{12}|[A-Za-z0-9_-]{24})$/;

export function isPublicSlug(value: string): boolean {
  return PUBLIC_SLUG_PATTERN.test(value);
}
