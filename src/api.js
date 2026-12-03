const KEY = 'finanzboard-token';

// The session token stays in localStorage. It runs out after 7 days without
// use; every answer brings a renewed one (see api/_lib.js), which replaces it.
export function loadToken() {
    try { return localStorage.getItem(KEY) || ''; } catch { return ''; }
}

export function saveToken(token) {
    try { token ? localStorage.setItem(KEY, token) : localStorage.removeItem(KEY); } catch { /* private mode */ }
}

export class Unauthorized extends Error {}

export async function api(path, token, { method = 'GET', body } = {}) {
    // The stored token is the freshest one; `token` is the fallback.
    if (token) token = loadToken() || token;
    const res = await fetch(`/api/${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    // Only while still signed in: an answer arriving after Abmelden must not
    // store a token again.
    const renewed = res.headers.get('X-Session-Token');
    if (renewed && token && loadToken()) saveToken(renewed);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !path.startsWith('login')) throw new Unauthorized(`${path}: ${data.reason || 'Nicht angemeldet'}`);
    if (!res.ok) throw new Error(data.error || `Fehler ${res.status}`);
    return data;
}
