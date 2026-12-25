'use client';
import { useSyncExternalStore } from 'react';

const LAPTOP = '(min-width: 64rem)'; // same as Tailwind's `lg`

const subscribe = (onChange: () => void) => {
  const query = matchMedia(LAPTOP);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** For layouts too different to switch with `lg:` classes. False on the server. */
export function useLaptop(): boolean {
  return useSyncExternalStore(subscribe, () => matchMedia(LAPTOP).matches, () => false);
}
