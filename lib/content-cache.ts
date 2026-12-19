/**
 * Tiny in-memory cache for the public /api/content feed.
 * Kept in its own module so the admin API can invalidate it on save.
 */
type ContentCache = { data: Record<string, unknown[]>; ts: number };

let cache: ContentCache | null = null;
const CACHE_TTL = 60_000;

export function getCachedContent(): Record<string, unknown[]> | null {
  if (cache && Date.now() - cache.ts < CACHE_TTL) {
    return cache.data;
  }
  return null;
}

export function setCachedContent(data: Record<string, unknown[]>): void {
  cache = { data, ts: Date.now() };
}

export function invalidateContentCache(): void {
  cache = null;
}
