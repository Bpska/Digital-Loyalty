import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, clearAdminSession, saveAdminTokens, apiError } from '../lib/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(
    Boolean(localStorage.getItem('heylane_superadmin_token'))
  );
  const [connectionError, setConnectionError] = useState('');
  const [revision, setRevision] = useState(0);
  const expire = () => {
    setUser(null);
    setLoading(false);
    setConnectionError('');
  };
  useEffect(() => {
    window.addEventListener('heylane-superadmin-session-expired', expire);
    const sync = (event) => {
      if (event.key === 'heylane_superadmin_token') setRevision((r) => r + 1);
    };
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('heylane-superadmin-session-expired', expire);
      window.removeEventListener('storage', sync);
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (!localStorage.getItem('heylane_superadmin_token')) {
      expire();
      return;
    }
    setLoading(true);
    setConnectionError('');
    api
      .get('/auth/me')
      .then((response) => {
        const profile = response?.user || response;
        if (profile?.platformRole !== 'SUPER_ADMIN') {
          clearAdminSession();
          throw new Error('Super administrator access is required.');
        }
        if (active)
          setUser({
            ...profile,
            role: profile.platformRole,
            fullName: profile.name || profile.fullName,
          });
      })
      .catch((error) => {
        if (
          active &&
          localStorage.getItem('heylane_superadmin_token') &&
          ![401, 403].includes(error.response?.status)
        )
          setConnectionError(apiError(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  const login = async (email, password) => {
    const result = await api.post(
      '/auth/login',
      {
        email: email.trim().toLowerCase(),
        password,
        deviceId: 'heylane-master-panel',
        platform: 'WEB',
      },
      { skipAuth: true }
    );
    const profile = result?.user;
    if (profile?.platformRole !== 'SUPER_ADMIN')
      throw new Error('This account does not have master panel access.');
    if (!result.tokens?.accessToken)
      throw new Error('The API did not return a valid session.');
    saveAdminTokens(result.tokens);
    setUser({ ...profile, role: profile.platformRole, fullName: profile.name });
    setConnectionError('');
    return profile;
  };
  const logout = async () => {
    try {
      await api.post('/auth/logout-everywhere');
    } catch {
    } finally {
      clearAdminSession();
    }
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        connectionError,
        login,
        logout,
        retry: () => setRevision((r) => r + 1),
        isAuthenticated: user?.platformRole === 'SUPER_ADMIN',
        isSuperAdmin: user?.platformRole === 'SUPER_ADMIN',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is required');
  return value;
}
