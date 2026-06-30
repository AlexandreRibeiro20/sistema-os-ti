import api, { getBaseUrl } from "./api";
import type { AnexoItem } from "../components/anexos/AnexoCard";

export const anexosService = {
  /** GET /chamados/:id/anexos */
  async getByChamado(chamadoId: string): Promise<AnexoItem[]> {
    const res = await api.get(`/chamados/${chamadoId}/anexos`);
    return res.data?.data ?? res.data;
  },

  /** DELETE /uploads/anexo/:id */
  async remove(id: string): Promise<void> {
    await api.delete(`/uploads/anexo/${id}`);
  },

  /** Retorna URL completa para download/view */
  getDownloadUrl(url: string): string {
    return `${getBaseUrl()}${url}`;
  },
};
