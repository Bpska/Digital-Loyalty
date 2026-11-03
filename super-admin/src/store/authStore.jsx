import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [token, setToken] = useState(() => {
    return localStorage.getItem('heylane_superadmin_token') || null;
  });

  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    const expireSession = () => {
      setUser(null);
      setToken(null);
      setLoading(false);
    };
    window.addEventListener('heylane-superadmin-session-expired', expireSession);
    return () => window.removeEventListener('heylane-superadmin-session-expired', expireSession);
  }, []);

  useEffect(() => {
    if (!token || user) return;
    let active = true;
    api.get('/auth/me')
      .then((response) => {
        const profile = response?.user || response;
        if (profile?.platformRole !== 'SUPER_ADMIN') {
          throw new Error('Super Administrator privileges required');
        }
        if (active) setUser({ ...profile, role: profile.platformRole });
      })
      .catch(() => {
        localStorage.removeItem('heylane_superadmin_token');
        localStorage.removeItem('heylane_superadmin_user');
        if (active) {
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, user]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
          email: email.trim().toLowerCase(),
          password,
          deviceId: typeof window !== 'undefined' ? (window.navigator?.userAgent || 'super-admin-web') : 'super-admin-web',
          platform: 'WEB',
        });
        const resData = res?.data || res;
        const authUser = resData?.user;
        const authTokens = resData?.tokens;

        if (!authTokens?.accessToken) {
          throw new Error('Authentication succeeded but no access token was returned');
        }
        if (authUser?.platformRole !== 'SUPER_ADMIN') {
          throw new Error('Access denied. Super Administrator privileges required.');
        }

      const userData = {
          ...authUser,
          role: authUser.platformRole,
        };
      const authToken = authTokens.accessToken;

      setUser(userData);
      setToken(authToken);
      localStorage.setItem('heylane_superadmin_user', JSON.stringify(userData));
      localStorage.setItem('heylane_superadmin_token', authToken);
      return userData;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout-everywhere');
    } catch {
      // The browser must still discard its session if the API is unavailable.
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('heylane_superadmin_user');
      localStorage.removeItem('heylane_superadmin_token');
    }
  };

  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.platformRole === 'SUPER_ADMIN';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        loading,
        isAuthenticated: !!token && isSuperAdmin,
        isSuperAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
