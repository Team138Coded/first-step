/**
 * A tiny localStorage-backed store for useSyncExternalStore. Data never leaves the
 * browser. Anything unreadable in storage (old shape, hand-edited, blocked storage)
 * falls back to `fallback` instead of breaking the page.
 */
export function persisted<T>(key: string, isValid: (value: unknown) => value is T) {
  const listeners = new Set<() => void>();
  let cache: T | undefined;
  let loaded = false;

  function read(): T | undefined {
    try {
      const raw = localStorage.getItem(key);
      const value: unknown = raw === null ? undefined : JSON.parse(raw);
      return isValid(value) ? value : undefined;
    } catch {
      return undefined;
    }
  }

  return {
    /** The saved value, read once per page load. */
    get(): T | undefined {
      if (!loaded) {
        cache = read();
        loaded = true;
      }
      return cache;
    },
    set(value: T) {
      cache = value;
      loaded = true;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // storage full or blocked: keep working for this visit
      }
      listeners.forEach((notify) => notify());
    },
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
  };
}
