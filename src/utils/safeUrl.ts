/** Sanitizes external URLs and local asset paths, blocking javascript:/data:/vbscript: XSS URIs. */
export function safeExternalHref(rawUrl: string | undefined | null, fallback = '#'): string {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    ) {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}
