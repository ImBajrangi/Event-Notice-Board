/**
 * Stale-While-Revalidate caching utility for client-side API requests
 * L1 In-Memory + L2 Versioned localStorage for instant mobile loads without stale leaks
 */
const CACHE_KEY = 'college_notice_board_data_v2';
let memoryNotices = null;

export function readCachedNotices() {
  if (memoryNotices) return memoryNotices;
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryNotices = parsed;
      return parsed;
    }
  } catch {
    // Ignore corrupt cache
  }
  return null;
}

export function writeCachedNotices(notices) {
  memoryNotices = Array.isArray(notices) ? notices : [];
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(memoryNotices));
  } catch {
    // Ignore storage quota errors
  }
}

export function invalidateNoticesCache() {
  memoryNotices = null;
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem('college_notice_board_data');
  } catch {
    // Ignore
  }
}

export async function fetchNoticesWithSWR(onData, onError, options = {}) {
  const { includePast = false } = options;

  // 1. Instantly hydrate from memory or localStorage for 0ms perceived latency
  if (!includePast) {
    const cached = readCachedNotices();
    if (cached) {
      onData(cached, true);
    }
  }

  // 2. Revalidate from server bypassing browser disk cache
  try {
    const qs = includePast ? `?includePast=1&t=${Date.now()}` : `?t=${Date.now()}`;
    const res = await fetch(`/api/notices${qs}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('API fetch failed');

    const data = await res.json();
    if (!includePast) {
      writeCachedNotices(data);
    }
    onData(data, false);
  } catch (err) {
    console.error('Failed to fetch fresh notices:', err);
    if (onError) onError(err);
  }
}
