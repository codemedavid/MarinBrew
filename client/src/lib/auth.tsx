import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { User } from "@shared/schema";

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

export const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for stored user session
    const storedUser = localStorage.getItem("merinbrew_user");
    const storedToken = localStorage.getItem("merinbrew_token");
    
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      } catch (error) {
        console.error("Error parsing stored user:", error);
        localStorage.removeItem("merinbrew_user");
        localStorage.removeItem("merinbrew_token");
      }
    }
    setIsLoading(false);
  }, []);

  const login = (authToken: string, userData: User) => {
    console.log("Auth context login called with:", { token: !!authToken, user: userData });
    setUser(userData);
    setToken(authToken);
    localStorage.setItem("merinbrew_user", JSON.stringify(userData));
    localStorage.setItem("merinbrew_token", authToken);
    console.log("Auth state updated, user:", userData.fullName, "role:", userData.role);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("merinbrew_user");
    localStorage.removeItem("merinbrew_token");
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
