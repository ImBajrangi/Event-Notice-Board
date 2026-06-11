/**
 * Stale-While-Revalidate caching utility for client-side API requests
 */
const CACHE_KEY = 'college_notice_board_data';

export async function fetchNoticesWithSWR(onData, onError) {
  // 1. Instantly read from localStorage if present
  try {
    const cachedData = localStorage.getItem(CACHE_KEY);
    if (cachedData) {
      const parsed = JSON.parse(cachedData);
      onData(parsed, true); // Send cached data with 'isCache' flag
    }
  } catch (err) {
    console.warn('Failed to load cached notices:', err);
  }

  // 2. Fetch fresh data from the server in the background
  try {
    const res = await fetch('/api/notices');
    if (!res.ok) throw new Error('API fetch failed');
    
    const data = await res.json();
    
    // Save fresh data to cache
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    
    // Trigger callback with fresh data
    onData(data, false);
  } catch (err) {
    console.error('Failed to fetch fresh notices:', err);
    if (onError) onError(err);
  }
}
