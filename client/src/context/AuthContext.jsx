import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAuthToken,
  fetchCurrentUser,
  getAuthToken,
  loginUser,
  registerUser,
  setAuthToken
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [error, setError] = useState('');

  const refreshUser = useCallback(async () => {
    const activeToken = getAuthToken();
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return null;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetchCurrentUser();
      const loadedUser = res?.data?.data?.user || res?.data?.user || null;
      setUser(loadedUser);
      setToken(activeToken);
      return loadedUser;
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuthToken();
        setToken('');
        setUser(null);
      } else {
        setError(err?.response?.data?.message || 'Unable to verify session right now.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    setError('');
    const res = await loginUser(credentials);
    const payload = res?.data?.data || res?.data || {};
    if (!payload.token || !payload.user) {
      throw new Error('Unexpected login response from server.');
    }
    setAuthToken(payload.token);
    setToken(payload.token);
    setUser(payload.user);
    return payload.user;
  }, []);

  const register = useCallback(async (details) => {
    setError('');
    const res = await registerUser(details);
    const payload = res?.data?.data || res?.data || {};
    if (!payload.token || !payload.user) {
      throw new Error('Unexpected registration response from server.');
    }
    setAuthToken(payload.token);
    setToken(payload.token);
    setUser(payload.user);
    return payload.user;
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
    setToken('');
    setUser(null);
    setError('');
  }, []);

  const value = useMemo(() => ({
    user,
    token,
    loading,
    error,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
    refreshUser
  }), [user, token, loading, error, login, register, logout, refreshUser]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
