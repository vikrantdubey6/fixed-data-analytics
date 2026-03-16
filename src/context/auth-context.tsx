"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type User = {
  email: string;
};

type AuthContextType = {
  isAuthenticated: boolean;
  user: User | null;
  login: (email: string, pass: string) => boolean;
  signup: (email: string, pass: string) => boolean;
  logout: () => void;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// A mock user database
const users: { [email: string]: string } = {
  "test@example.com": "password"
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Mock session check
    try {
      const storedUser = sessionStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error("Could not parse user from session storage", e);
      sessionStorage.removeItem('user');
    }
    setIsLoading(false);
  }, []);

  const login = (email: string, pass: string) => {
    if (users[email] && users[email] === pass) {
      const loggedInUser = { email };
      setUser(loggedInUser);
      sessionStorage.setItem('user', JSON.stringify(loggedInUser));
      return true;
    }
    return false;
  };

  const signup = (email: string, pass: string) => {
    if (users[email]) {
      return false; // User already exists
    }
    users[email] = pass;
    const newUser = { email };
    setUser(newUser);
    sessionStorage.setItem('user', JSON.stringify(newUser));
    return true;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('user');
    // Optionally redirect to home
    window.location.href = '/';
  };

  const value = {
    isAuthenticated: !!user,
    user,
    login,
    signup,
    logout,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
