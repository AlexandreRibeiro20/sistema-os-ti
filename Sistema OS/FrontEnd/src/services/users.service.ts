import api from "./api";
import { User } from "./auth.service";

export interface TecnicoResponse {
  id: string;
  nome: string;
  email: string;
  cargo: string | null;
  avatar: string | null;
  role: {
    name: string;
    slug: string;
  };
  _count: {
    chamadosAtribuidos: number;
  };
}

const extract = <T>(response: { data: any }): T => response.data?.data ?? response.data;

export const usersService = {
  async getTecnicos(): Promise<TecnicoResponse[]> {
    const response = await api.get("/users/tecnicos");
    return extract<TecnicoResponse[]>(response);
  },

  async getUserById(id: string): Promise<User> {
    const response = await api.get(`/users/${id}`);
    return extract<User>(response);
  },

  async update(id: string, data: Partial<User>): Promise<User> {
    const response = await api.patch(`/users/${id}`, data);
    return extract<User>(response);
  },

  async changePassword(id: string, data: any): Promise<any> {
    const response = await api.patch(`/users/${id}/change-password`, data);
    return extract<any>(response);
  },

  async updateAvatar(id: string, file: File): Promise<{ id: string; avatar: string }> {
    const formData = new FormData();
    formData.append("avatar", file);
    const response = await api.patch(`/users/${id}/avatar`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return extract<{ id: string; avatar: string }>(response);
  },

  async getAllUsers(params?: {
    search?: string;
    page?: number;
    limit?: number;
    roleId?: string;
    departamentoId?: string;
    isActive?: boolean;
  }): Promise<{ data: User[]; meta: any }> {
    const response = await api.get("/users", { params });
    const payload = response.data;
    if (payload && payload.success !== undefined) {
      return {
        data: payload.data ?? [],
        meta: payload.meta ?? { total: 0, page: 1, limit: 10, totalPages: 1 },
      };
    }
    return {
      data: payload?.data ?? (Array.isArray(payload) ? payload : []),
      meta: payload?.meta ?? { total: 0, page: 1, limit: 10, totalPages: 1 },
    };
  },

  async createUser(data: any): Promise<User> {
    const response = await api.post("/users", data);
    return extract<User>(response);
  },

  async toggleActive(id: string): Promise<any> {
    const response = await api.patch(`/users/${id}/toggle-active`);
    return extract<any>(response);
  },

  async deleteUser(id: string): Promise<any> {
    const response = await api.delete(`/users/${id}`);
    return extract<any>(response);
  },

  async resetPassword(id: string, data: { novaSenha: string }): Promise<any> {
    const response = await api.patch(`/users/${id}/reset-password`, data);
    return extract<any>(response);
  },

  async getRoles(): Promise<any[]> {
    const response = await api.get("/roles");
    return extract<any[]>(response);
  },

  async getDepartamentos(): Promise<any[]> {
    const response = await api.get("/departamentos");
    return extract<any[]>(response);
  },

  async getPendentes(): Promise<User[]> {
    const response = await api.get("/users/pendentes");
    return extract<User[]>(response);
  },

  async aprovar(id: string): Promise<any> {
    const response = await api.patch(`/users/${id}/aprovar`);
    return extract<any>(response);
  },

  async rejeitar(id: string, motivo: string): Promise<any> {
    const response = await api.patch(`/users/${id}/rejeitar`, { motivo });
    return extract<any>(response);
  },

  async bloquear(id: string, motivo: string): Promise<any> {
    const response = await api.patch(`/users/${id}/bloquear`, { motivo });
    return extract<any>(response);
  },

  async desbloquear(id: string): Promise<any> {
    const response = await api.patch(`/users/${id}/desbloquear`);
    return extract<any>(response);
  },
};
