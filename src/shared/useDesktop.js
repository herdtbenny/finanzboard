import { useSyncExternalStore } from 'react';

// Wide screens (MacBook, iPad in landscape) get the desktop app, everything
// narrower the compact one. Same width as Tailwind's `lg:`.
const query = window.matchMedia('(min-width: 1024px)');

function subscribe(l) {
    query.addEventListener('change', l);
    return () => query.removeEventListener('change', l);
}

export const useDesktop = () => useSyncExternalStore(subscribe, () => query.matches);
