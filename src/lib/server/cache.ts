import "server-only";

/**
 * In-memory stale-while-revalidate cache.
 *
 * Upstream APIs are rate limited and the same few answers serve every visitor,
 * so each key is fetched at most once per TTL. A stale value is returned
 * immediately while one refresh runs in the background; if the refresh fails,
 * the stale value keeps being served and is marked with its real age.
 */

interface Entry<T> {
  value: T;
  fetchedAt: number;
}

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export interface Cached<T> {
  value: T;
  /** When the value was actually fetched from upstream. */
  fetchedAt: number;
  /** True when the value is older than its TTL. */
  stale: boolean;
}

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<Cached<T>> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;

  const refresh = (): Promise<T> => {
    const running = inflight.get(key) as Promise<T> | undefined;
    if (running) return running;
    const p = load()
      .then((value) => {
        store.set(key, { value, fetchedAt: Date.now() });
        return value;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  };

  if (hit) {
    const age = now - hit.fetchedAt;
    if (age < ttlMs) return { value: hit.value, fetchedAt: hit.fetchedAt, stale: false };
    // Stale: serve it now, refresh behind. Swallow errors; the next call retries.
    refresh().catch(() => {});
    return { value: hit.value, fetchedAt: hit.fetchedAt, stale: true };
  }

  const value = await refresh();
  return { value, fetchedAt: Date.now(), stale: false };
}

/** Seed the cache, e.g. from the committed snapshot, without marking it fresh. */
export function seed<T>(key: string, value: T, fetchedAt: number): void {
  if (!store.has(key)) store.set(key, { value, fetchedAt });
}

/** Whether any value, fresh or stale, is held for this key. */
export function has(key: string): boolean {
  return store.has(key);
}
