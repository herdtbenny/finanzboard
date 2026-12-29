import { useState } from 'react';

// Whether a card is folded up, by name; kept in localStorage so it stays that
// way after a reload.
const keyOf = (name) => `finanzboard.closed.${name}`;

function read(name) {
    try { return localStorage.getItem(keyOf(name)) === '1'; } catch { return false; }
}

export function useFold(name) {
    const [closed, setClosed] = useState(() => read(name));
    function toggle() {
        try { closed ? localStorage.removeItem(keyOf(name)) : localStorage.setItem(keyOf(name), '1'); } catch { /* private mode */ }
        setClosed(!closed);
    }
    return [closed, toggle];
}
