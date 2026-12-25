'use client';
import { useSyncExternalStore } from 'react';

const subscribe = (tick: () => void) => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
};

/**
 * Current time in ms, one tick a second. Null on the server and during hydration,
 * because the server cannot know the visitor's clock or time zone.
 */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => null,
  );
}
