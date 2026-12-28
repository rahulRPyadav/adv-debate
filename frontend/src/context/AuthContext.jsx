import {
  createContext,
  useCallback,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await api.get("/auth/me");
        setUser(response.data.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    setUser(response.data.user);

    return response.data.user;
  };

  const logout = async () => {
    await api.post("/auth/logout");
    setUser(null);
  };

  const clearSession = useCallback(() => setUser(null), []);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, updateCurrentUser: setUser, clearSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}