const BASE = `${import.meta.env.VITE_API_URL || ''}/api`;

// "Remember me" -> localStorage (persists); otherwise sessionStorage (cleared when the tab closes).
export const tokenStore = {
  get: () => localStorage.getItem('ss_token') || sessionStorage.getItem('ss_token'),
  set(token, remember) {
    this.clear();
    (remember ? localStorage : sessionStorage).setItem('ss_token', token);
  },
  clear() {
    localStorage.removeItem('ss_token');
    sessionStorage.removeItem('ss_token');
  },
};

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = tokenStore.get();
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || 'Something went wrong.', res.status, data.fields);
  return data;
}
