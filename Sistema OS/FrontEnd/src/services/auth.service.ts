import api from "./api";

// Perfil de role retornado pelo backend
export interface UserRole {
  id: string;
  name: string;
  slug: "administrador" | "gestor" | "tecnico" | "usuario";
}

// Departamento retornado pelo backend
export interface UserDepartamento {
  id: string;
  nome: string;
  sigla?: string;
}

// User completo conforme retorno do backend em /auth/login
export interface User {
  id: string;
  nome: string;
  email: string;
  cargo?: string | null;
  matricula?: string | null;
  telefone?: string | null;
  avatar?: string | null;
  cpf?: string | null;
  status?: "ATIVO" | "PENDENTE_APROVACAO" | "BLOQUEADO" | "INATIVO";
  role: UserRole;
  permissions: string[];
  departamento?: UserDepartamento | null;
}

export interface AuthResponse {
  success: boolean;
  data: {
    accessToken: string;
    refreshToken: string;
    expiresIn: string;
    user: User;
  };
}

export interface LoginCredentials {
  email: string;
  senha: string;
}

export interface RegisterData {
  nome: string;
  cpf: string;
  email: string;
  telefone?: string;
  departamentoId: string;
  cargo?: string;
  matricula?: string;
  senha: string;
  confirmarSenha: string;
  aceiteVeracidade: boolean;
  aceiteLgpd: boolean;
}

export interface CheckCpfResponse {
  valid: boolean;
  exists: boolean;
  message: string;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", credentials);
    return response.data;
  },

  async register(data: RegisterData): Promise<{ message: string }> {
    const response = await api.post("/auth/register", data);
    return response.data?.data ?? response.data;
  },

  async logout(refreshToken?: string): Promise<void> {
    try {
      await api.post("/auth/logout", { refreshToken });
    } catch {
      // Ignora erros de rede no logout — limpa o estado local de qualquer forma
    }
  },

  async getProfile(): Promise<User> {
    const response = await api.get("/auth/me");
    // Resposta envelopada: { success, data: <User> }
    return response.data?.data ?? response.data;
  },

  async forgotPassword(email: string): Promise<{ message: string; devToken?: string }> {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data?.data ?? response.data;
  },

  async resetPassword(data: {
    token: string;
    novaSenha: string;
    confirmarSenha: string;
  }): Promise<{ message: string }> {
    const response = await api.post("/auth/reset-password", data);
    return response.data?.data ?? response.data;
  },

  async checkCpf(cpf: string): Promise<CheckCpfResponse> {
    const cleanCpf = cpf.replace(/\D/g, "");
    const response = await api.get(`/auth/check-cpf/${cleanCpf}`);
    return response.data?.data ?? response.data;
  },
};
