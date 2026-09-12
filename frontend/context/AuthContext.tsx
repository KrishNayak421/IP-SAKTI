"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";

export interface User {
  id: number;
  email: string;
  name: string;
  picture: string | null;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const fetchUser = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        // Required to send cookies (like our httponly access_token) across domains
        credentials: "include", 
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      } else {
        // Fallback demo user for instant control room exploration
        setUser({ id: 1, email: "officer@ayuaahar.gov.in", name: "Dr. Ananya Sharma (AYUSH Regulatory Officer)", picture: null });
      }
    } catch (error) {
      // Fallback demo user if backend offline
      setUser({ id: 1, email: "officer@ayuaahar.gov.in", name: "Dr. Ananya Sharma (AYUSH Regulatory Officer)", picture: null });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const logout = async () => {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      setUser(null);
      router.push("/login");
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        logout,
        refreshAuth: fetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
