import api, { getBaseUrl } from "./api";
import type { Anexo } from "../types";

export interface EquipamentoArquivosResponse {
  equipamentoId: string;
  foto?: string | null;
  total: number;
  anexos: Anexo[];
}

const BASE_URL = getBaseUrl();

export const equipamentoArquivosService = {
  /** GET /uploads/equipamentos/:id/arquivos */
  async getArquivos(equipamentoId: string): Promise<EquipamentoArquivosResponse> {
    const res = await api.get(`/uploads/equipamentos/${equipamentoId}/arquivos`);
    return res.data?.data ?? res.data;
  },

  /** POST /uploads/equipamentos/:id/documentos — múltiplos arquivos */
  async uploadDocumentos(
    equipamentoId: string,
    files: File[],
    onProgress?: (pct: number) => void,
  ): Promise<{ message: string; anexos: Anexo[] }> {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    const res = await api.post(`/uploads/equipamentos/${equipamentoId}/documentos`, form, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (e) => {
        if (e.total && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
    return res.data?.data ?? res.data;
  },

  /** POST /uploads/equipamentos/:id/foto — atualiza foto principal */
  async uploadFoto(
    equipamentoId: string,
    file: File,
  ): Promise<{ url: string; filename: string; equipamentoId: string }> {
    const form = new FormData();
    form.append("file", file);
    const res = await api.post(`/uploads/equipamentos/${equipamentoId}/foto`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data ?? res.data;
  },

  /** DELETE /uploads/anexo/:id */
  async removeAnexo(id: string): Promise<void> {
    await api.delete(`/uploads/anexo/${id}`);
  },

  /** Retorna URL completa */
  fullUrl(url: string): string {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${BASE_URL}${url}`;
  },
};
