import api from "./api";
import type { Notificacao, PaginatedNotificacoes } from "../types";

const extract = <T>(response: { data: any }): T => response.data?.data ?? response.data;

export const notificationsService = {
  async getAll(page = 1, limit = 20): Promise<PaginatedNotificacoes> {
    const response = await api.get("/notifications", { params: { page, limit } });
    return extract<PaginatedNotificacoes>(response);
  },

  async getUnreadCount(): Promise<{ count: number }> {
    const response = await api.get("/notifications/nao-lidas");
    return extract<{ count: number }>(response);
  },

  async markAsRead(id: string): Promise<Notificacao> {
    const response = await api.patch(`/notifications/${id}/lida`);
    return extract<Notificacao>(response);
  },

  async markAllAsRead(): Promise<{ message: string }> {
    const response = await api.patch("/notifications/marcar-todas-lidas");
    return extract<{ message: string }>(response);
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/notifications/${id}`);
  },

  async deleteAll(): Promise<{ message: string }> {
    const response = await api.delete("/notifications");
    return extract<{ message: string }>(response);
  },
};
