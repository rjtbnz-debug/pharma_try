const isBrowser = typeof window !== 'undefined';

type StorageShape<T> = {
  read: () => T | null;
  write: (value: T) => void;
  clear: () => void;
};

function createStorage<T>(key: string, fallback: () => T): StorageShape<T> {
  return {
    read: () => {
      if (!isBrowser) {
        return fallback();
      }

      const raw = window.localStorage.getItem(key);
      if (!raw) {
        return fallback();
      }

      try {
        return JSON.parse(raw) as T;
      } catch (error) {
        console.warn('Failed to parse storage payload', error);
        return fallback();
      }
    },
    write: (value: T) => {
      if (!isBrowser) {
        return;
      }

      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        console.warn('Failed to write to storage', error);
      }
    },
    clear: () => {
      if (!isBrowser) {
        return;
      }

      try {
        window.localStorage.removeItem(key);
      } catch (error) {
        console.warn('Failed to clear storage', error);
      }
    },
  };
}

export function withStorage<T>(key: string, fallback: () => T) {
  return createStorage<T>(key, fallback);
}
