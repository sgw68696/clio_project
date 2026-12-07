import { useEffect, useState } from 'react';

/**
 * State that survives step changes, navigation and refreshes within the tab.
 * Used to keep the customer's chosen Genie package and document list intact
 * through the documents step and checkout preparation.
 */
export const usePersistedState = <T,>(key: string, initial: T) => {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw === null) return initial;
      return JSON.parse(raw) as T;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      if (value === null || value === undefined) {
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, JSON.stringify(value));
      }
    } catch {
      // Storage unavailable — the in-memory value still works for this visit.
    }
  }, [key, value]);

  return [value, setValue] as const;
};