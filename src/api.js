export const API_BASE = 'http://localhost:3000/api';

export async function apiRequest(method, path, body = null) {
    // Try to get from Alpine store first, fallback to localStorage
    let token = window.Alpine?.store('auth')?.token;

    if (!token) {
        token = localStorage.getItem('auth_token');
        if (token && token.startsWith('"') && token.endsWith('"')) {
            try {
                token = JSON.parse(token);
            } catch (e) {
                // fallback
            }
        }
    }

    const opts = {
        method,
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`${API_BASE}${path}`, opts);

    if (res.status === 401) {
        localStorage.removeItem('auth_token');
        window.location.hash = '#/login';
        throw new Error('Unauthenticated');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { data });
    return data;
}
