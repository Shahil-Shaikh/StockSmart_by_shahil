import { ApiError } from './errors.js';
import { tokenStore } from './tokenStore.js';
import { mockRequest } from './mock/mockServer.js';

const BASE = `${import.meta.env.VITE_API_URL || ''}/api`;

// Demo mode is opt-in. Set VITE_USE_MOCK=true to use browser localStorage.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export async function api(path, options = {}) {
  const isAuth = path.startsWith('/auth');
  if (USE_MOCK && !isAuth) return mockRequest(path, options, tokenStore.get());

  const { method = 'GET', body } = options;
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
  if (!res.ok) {
    if (res.status === 401 && !isAuth) window.dispatchEvent(new Event('ss:unauthorized'));
    throw new ApiError(data.message || 'Something went wrong.', res.status, data.fields);
  }
  return data;
}

export { ApiError, tokenStore };
