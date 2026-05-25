'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: 'user' | 'admin';
  skillLevel: 'beginner' | 'intermediate' | 'advanced' | 'pro';
  sports?: string[];
  rating?: { overall: number; totalRatings: number };
  stats?: { totalMatches: number; totalHoursPlayed: number };
  favouriteVenues?: string[];
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string, phone?: string, skillLevel?: string, sports?: string[]) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    setTimeout(() => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        refreshUser().finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }, 0);
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
    toast.success(`Welcome back, ${data.user.name}! 🏸`);
    return data.user;
  };

  const register = async (name: string, email: string, password: string, phone?: string, skillLevel?: string, sports?: string[]) => {
    const { data } = await api.post('/auth/register', { name, email, password, phone, skillLevel, sports });
    localStorage.setItem('accessToken', data.accessToken);
    setUser(data.user);
    toast.success('Account created! Welcome to Playo 🎉');
    return data.user;
  };

  const logout = async () => {
    await api.post('/auth/logout');
    localStorage.removeItem('accessToken');
    setUser(null);
    toast.success('Logged out');
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin: user?.role === 'admin', login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
