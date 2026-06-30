import React, { createContext, useState, useEffect, ReactNode } from "react";
import { toast } from "sonner";
import { authService, LoginCredentials, User } from "../services/auth.service";
import api from "../services/api";

interface AuthContextData {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem("@OS-TI:token");
    const storedUser = localStorage.getItem("@OS-TI:user");

    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("@OS-TI:user");
      }

      // Valida token no servidor em background (não bloqueia a UI)
      authService.getProfile().catch(() => {
        // Token inválido/expirado — limpa estado
        localStorage.removeItem("@OS-TI:token");
        localStorage.removeItem("@OS-TI:refreshToken");
        localStorage.removeItem("@OS-TI:user");
        setToken(null);
        setUser(null);
      });
    }

    setIsLoading(false);

    // Escuta o evento de token expirado vindo do interceptor do Axios
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
      localStorage.removeItem("@OS-TI:token");
      localStorage.removeItem("@OS-TI:refreshToken");
      localStorage.removeItem("@OS-TI:user");
      toast.error("Sua sessão expirou. Por favor, faça login novamente.");
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, []);

  const login = async (credentials: LoginCredentials) => {
    try {
      const response = await authService.login(credentials);

      const { accessToken, refreshToken, user: userData } = response.data;

      // Persistir no Local Storage
      localStorage.setItem("@OS-TI:token", accessToken);
      localStorage.setItem("@OS-TI:refreshToken", refreshToken);
      localStorage.setItem("@OS-TI:user", JSON.stringify(userData));

      // Atualizar Estado
      setToken(accessToken);
      setUser(userData);

      toast.success(`Bem-vindo(a) de volta, ${userData.nome}!`);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "E-mail ou senha incorretos.";
      toast.error(Array.isArray(errorMessage) ? errorMessage[0] : errorMessage);
      throw error;
    }
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem("@OS-TI:refreshToken") ?? undefined;

    // Revoga tokens no servidor (fire-and-forget com tratamento interno no service)
    await authService.logout(refreshToken);

    // Limpa estado local
    localStorage.removeItem("@OS-TI:token");
    localStorage.removeItem("@OS-TI:refreshToken");
    localStorage.removeItem("@OS-TI:user");
    setToken(null);
    setUser(null);

    toast.info("Você saiu do sistema.");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
