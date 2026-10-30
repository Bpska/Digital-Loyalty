import React, { createContext, useContext, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('heylane_superadmin_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('heylane_superadmin_token') || null;
  });

  const [loading, setLoading] = useState(false);

  const login = async (emailOrUserData, passwordOrToken) => {
    setLoading(true);
    try {
      let userData;
      let authToken;

      if (typeof emailOrUserData === 'string') {
        const email = emailOrUserData.trim().toLowerCase();
        const password = passwordOrToken;
        const res = await api.post('/auth/login', {
          email,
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

        userData = {
          ...authUser,
          role: authUser.platformRole,
        };
        authToken = authTokens.accessToken;
      } else {
        userData = emailOrUserData;
        authToken = passwordOrToken;
      }

      setUser(userData);
      setToken(authToken);
      localStorage.setItem('heylane_superadmin_user', JSON.stringify(userData));
      localStorage.setItem('heylane_superadmin_token', authToken);
      return userData;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('heylane_superadmin_user');
    localStorage.removeItem('heylane_superadmin_token');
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
