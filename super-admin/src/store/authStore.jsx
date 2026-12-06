import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, clearAdminSession, saveAdminTokens, apiError } from '../lib/api';
const AuthContext = createContext(null);
const ALL_PERMISSIONS = [
  'overview:read',
  'businesses:read',
  'businesses:manage',
  'users:read',
  'user_activity:read',
  'staff:read',
  'staff:manage',
  'billing:read',
  'billing:manage',
  'analytics:read',
  'notifications:send',
  'audit_logs:read',
  'health:read',
  'health:manage',
  'privacy:read',
  'privacy:manage',
  'support:read',
  'support:manage',
  'support:shifts',
  'support:escalate',
  'moderation:manage',
  'access:manage',
  'agents:manage',
  'settings:manage',
];

function normalizeStaffProfile(profile) {
  if (!profile) return null;
  const staff = profile.platformStaff;
  const hasSuperRole =
    profile.platformRole === 'SUPER_ADMIN' ||
    (staff?.isActive && staff?.role === 'SUPER_ADMIN');
  const hasStaffAccess = Boolean(staff?.isActive) || profile.platformRole === 'SUPER_ADMIN';
  if (!hasStaffAccess) return null;

  const staffRole = staff?.role || (hasSuperRole ? 'SUPER_ADMIN' : profile.platformRole);
  const permissions = hasSuperRole
    ? ALL_PERMISSIONS
    : Array.isArray(staff?.permissions)
      ? staff.permissions
      : [];

  return {
    ...profile,
    role: staffRole,
    staffRole,
    permissions,
    isSuperAdmin: hasSuperRole,
    mustChangePassword: Boolean(staff?.mustChangePassword),
    fullName: profile.name || profile.fullName,
  };
}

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
        const normalized = normalizeStaffProfile(profile);
        if (!normalized) {
          clearAdminSession();
          throw new Error('Internal Master Panel staff access is required.');
        }
        if (active) setUser(normalized);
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
    let normalized = normalizeStaffProfile(profile);
    if (!result.tokens?.accessToken)
      throw new Error('The API did not return a valid session.');
    saveAdminTokens(result.tokens);
    try {
      const me = await api.get('/auth/me');
      normalized = normalizeStaffProfile(me?.user || me) || normalized;
    } catch {
      // fallback to login user payload
    }
    if (!normalized) {
      clearAdminSession();
      throw new Error('This account does not have Master Panel staff access.');
    }
    setUser(normalized);
    setConnectionError('');
    return normalized;
  };
  const logout = async () => {
    try {
      await api.post('/auth/logout-everywhere');
    } catch {
    } finally {
      clearAdminSession();
    }
  };
  const hasPermission = (perm) => {
    if (!user) return false;
    if (user.isSuperAdmin || user.platformRole === 'SUPER_ADMIN') return true;
    if (!perm) return true;
    return Array.isArray(user.permissions) && user.permissions.includes(perm);
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        connectionError,
        login,
        logout,
        hasPermission,
        refreshMe: () => setRevision((r) => r + 1),
        retry: () => setRevision((r) => r + 1),
        mustChangePassword: Boolean(user?.mustChangePassword),
        isAuthenticated: Boolean(user),
        isSuperAdmin: Boolean(user?.isSuperAdmin || user?.platformRole === 'SUPER_ADMIN'),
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
