// hooks/useReducedMotion.ts — Respects both OS preference and user setting
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'pierres-motion';

/**
 * Returns true if animations should be reduced.
 * Combines:
 *  1. OS `prefers-reduced-motion` media query
 *  2. User's manual setting (stored in localStorage)
 *
 * The most restrictive value wins.
 */
export function useReducedMotion(): boolean {
  const [osPrefers, setOsPrefers] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [userPrefers, setUserPrefers] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(STORAGE_KEY) === 'reduced';
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setOsPrefers(e.matches);
    mq.addEventListener('change', handler);

    // Also listen for storage changes (other tabs)
    const storageHandler = () => {
      setUserPrefers(localStorage.getItem(STORAGE_KEY) === 'reduced');
    };
    window.addEventListener('storage', storageHandler);

    return () => {
      mq.removeEventListener('change', handler);
      window.removeEventListener('storage', storageHandler);
    };
  }, []);

  return osPrefers || userPrefers;
}

/**
 * Toggle user's motion preference.
 */
export function toggleMotionPreference(reduced: boolean) {
  if (reduced) {
    localStorage.setItem(STORAGE_KEY, 'reduced');
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
  window.dispatchEvent(new StorageEvent('storage'));
}
