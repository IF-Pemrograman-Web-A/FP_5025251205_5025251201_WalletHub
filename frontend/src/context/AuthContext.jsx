import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
} from '../api/client';
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  useEffect(() => {
    let active = true;
    const savedToken = getStoredToken();

    if (!savedToken) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    fetchCurrentUser()
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        setStoredAuth(savedToken, profile);
      })
      .catch((err) => {
        if (!active) return;
        // Keep cached user if offline; only clear auth on 401 Unauthorized
        if (err?.status === 401) {
          clearStoredAuth();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setStoredAuth(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    setStoredAuth(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (navigator.onLine) {
        await logoutUser();
      }
    } catch {
      // Proceed with local logout even if network or token already expired
    } finally {
      clearStoredAuth();
      setToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
