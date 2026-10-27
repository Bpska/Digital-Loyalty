import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('heylane_superadmin_user');
      return stored
        ? JSON.parse(stored)
        : {
            id: 'SA-001',
            fullName: 'Prakash Mahali',
            name: 'Prakash Mahali',
            email: 'root@heylane.com',
            role: 'SUPER_ADMIN',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
          };
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('heylane_superadmin_token') || 'mock_sa_token_2026';
  });

  const [loading, setLoading] = useState(false);

  const login = async (emailOrUserData, passwordOrToken) => {
    let userData;
    let authToken;

    if (typeof emailOrUserData === 'string') {
      userData = {
        id: 'SA-001',
        fullName: 'Prakash Mahali',
        name: 'Prakash Mahali',
        email: emailOrUserData,
        role: 'SUPER_ADMIN',
      };
      authToken = 'mock_sa_jwt_token_' + Date.now();
    } else {
      userData = emailOrUserData;
      authToken = passwordOrToken;
    }

    setUser(userData);
    setToken(authToken);
    localStorage.setItem('heylane_superadmin_user', JSON.stringify(userData));
    localStorage.setItem('heylane_superadmin_token', authToken);
    return userData;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('heylane_superadmin_user');
    localStorage.removeItem('heylane_superadmin_token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        loading,
        isAuthenticated: !!token && user?.role === 'SUPER_ADMIN',
        isSuperAdmin: user?.role === 'SUPER_ADMIN',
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
