import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(tokenStore.get()));

  // Restore the session from a stored token.
  useEffect(() => {
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setBooting(false));
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Any API call that comes back 401 (expired token) logs the user out.
  useEffect(() => {
    window.addEventListener('ss:unauthorized', logout);
    return () => window.removeEventListener('ss:unauthorized', logout);
  }, [logout]);

  const login = useCallback(async ({ email, password, remember }) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password, remember } });
    tokenStore.set(d.token, remember);
    setUser(d.user);
  }, []);

  const register = useCallback(async (form) => {
    const d = await api('/auth/register', { method: 'POST', body: form });
    tokenStore.set(d.token, false);
    setUser(d.user);
  }, []);

  const value = useMemo(() => ({ user, booting, login, register, logout }), [user, booting, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
