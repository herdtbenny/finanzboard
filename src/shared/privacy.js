import { useSyncExternalStore } from 'react';

// "Beträge verbergen": hides balances and the total, e.g. when showing the
// app to someone. Kept in localStorage so it stays on after a reload.
const KEY = 'finanzboard.hideBalances';
const listeners = new Set();

function read() {
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function setHidden(on) {
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ }
    listeners.forEach((l) => l());
}

function subscribe(l) {
    listeners.add(l);
    return () => listeners.delete(l);
}

export const useHidden = () => useSyncExternalStore(subscribe, read);

export const MASK = '•••••• €';
