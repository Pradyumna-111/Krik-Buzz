export const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `http_${res.status}`);
  return data;
}

export const tokenStore = {
  get: () => (typeof window === 'undefined' ? null : localStorage.getItem('kb_token')),
  set: (t) => localStorage.setItem('kb_token', t),
  clear: () => localStorage.removeItem('kb_token'),
};
