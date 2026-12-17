export type StorageListener = (value: unknown) => void;

/**
 * Тонкая типизированная обёртка над IPC-хранилищем мода.
 * Хранит последние известные значения в памяти, чтобы UI мог читать их синхронно,
 * и поддерживает подписки на изменения конкретных ключей.
 */
export class CoreStorage {
  private cache = new Map<string, unknown>();
  private listeners = new Map<string, Set<StorageListener>>();
  private connected = false;

  connect(): void {
    if (this.connected) return;
    this.connected = true;

    try {
      window.yandexMusicMod.onStorageChanged((key: string, value: unknown) => {
        this.applyExternal(key, value);
      });
    } catch (error) {
      console.error("[ModCore] Failed to subscribe to storage changes:", error);
    }
  }

  async get<T>(key: string, fallback: T): Promise<T> {
    try {
      const value = await window.yandexMusicMod.getStorageValue(key);
      const resolved = value === null || value === undefined ? fallback : (value as T);
      this.cache.set(key, resolved);
      return resolved;
    } catch (error) {
      console.error(`[ModCore] Failed to read "${key}":`, error);
      return fallback;
    }
  }

  getCached<T>(key: string, fallback: T): T {
    if (!this.cache.has(key)) return fallback;
    const value = this.cache.get(key);
    return value === null || value === undefined ? fallback : (value as T);
  }

  set<T>(key: string, value: T): void {
    this.cache.set(key, value);
    try {
      window.yandexMusicMod.setStorageValue(key, value);
    } catch (error) {
      console.error(`[ModCore] Failed to write "${key}":`, error);
    }
    this.notify(key, value);
  }

  subscribe(key: string, listener: StorageListener): () => void {
    let set = this.listeners.get(key);
    if (!set) {
      set = new Set();
      this.listeners.set(key, set);
    }
    set.add(listener);

    return () => {
      set?.delete(listener);
    };
  }

  subscribeMany(keys: string[], listener: (key: string, value: unknown) => void): () => void {
    const disposers = keys.map((key) => this.subscribe(key, (value) => listener(key, value)));
    return () => disposers.forEach((dispose) => dispose());
  }

  private applyExternal(key: string, value: unknown): void {
    const previous = this.cache.get(key);
    if (previous === value) return;
    this.cache.set(key, value);
    this.notify(key, value);
  }

  private notify(key: string, value: unknown): void {
    const set = this.listeners.get(key);
    if (!set) return;

    for (const listener of Array.from(set)) {
      try {
        listener(value);
      } catch (error) {
        console.error(`[ModCore] Storage listener for "${key}" failed:`, error);
      }
    }
  }
}
