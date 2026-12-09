import React, { createContext, useContext, useEffect, useState } from 'react';

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  login: (emailOrUser: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, name: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('sempatin_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch (e) {
        const defaultMgr = { id: 'user_manager', email: 'manager@sempatin.ai', displayName: 'System Manager' };
        setUser(defaultMgr);
        localStorage.setItem('sempatin_user', JSON.stringify(defaultMgr));
      }
    } else {
      // Default to manager for instant zero-friction sqlite experience
      const defaultMgr = { id: 'user_manager', email: 'manager@sempatin.ai', displayName: 'System Manager' };
      setUser(defaultMgr);
      localStorage.setItem('sempatin_user', JSON.stringify(defaultMgr));
    }
    setLoading(false);
  }, []);

  const login = async (emailOrUser: string, pass: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrUser, password: pass }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Login failed');
    }
    setUser(data.user);
    localStorage.setItem('sempatin_user', JSON.stringify(data.user));
  };

  const register = async (email: string, pass: string, displayName: string) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass, displayName }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Registration failed');
    }
    setUser(data.user);
    localStorage.setItem('sempatin_user', JSON.stringify(data.user));
  };

  const signInWithGoogle = async () => {
    const googleUser = { id: 'google_user_' + Date.now(), email: 'google.user@sempatin.ai', displayName: 'Google User' };
    setUser(googleUser);
    localStorage.setItem('sempatin_user', JSON.stringify(googleUser));
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem('sempatin_user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
