import api from "./api";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface UploadResult {
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface SavedAnexo extends UploadResult {
  id: string;
  chamadoId?: string;
  createdAt?: string;
}

export interface GetUploadsResponse {
  chamadoId: string;
  total: number;
  anexos: Array<SavedAnexo & { nomeOriginal: string; nomeArquivo: string; tamanho: number }>;
}

// ─── Validação client-side ────────────────────────────────────────────────────

const ALLOWED_MIMES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export function validateUploadFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_MIMES.includes(file.type)) {
    return {
      valid: false,
      error: `Tipo não permitido: ${file.type}. Use JPG, PNG, WebP ou PDF.`,
    };
  }
  if (file.size > MAX_SIZE) {
    return { valid: false, error: `Arquivo muito grande. Máximo: 10 MB.` };
  }
  return { valid: true };
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const uploadService = {
  /**
   * POST /uploads/chamados
   * Faz upload de um único arquivo para o diretório de chamados.
   * Suporta callback de progresso (0–100).
   */
  async uploadChamado(
    file: File,
    onProgress?: (percent: number) => void,
    chamadoId?: string,
  ): Promise<UploadResult> {
    const form = new FormData();
    if (chamadoId) {
      form.append("files", file);
    } else {
      form.append("file", file);
    }

    const url = chamadoId ? `/uploads/chamado/${chamadoId}` : "/uploads/chamados";
    const response = await api.post(url, form, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });

    const data = response.data?.data ?? response.data;
    if (chamadoId && data?.anexos && data.anexos[0]) {
      return data.anexos[0] as UploadResult;
    }
    return data as UploadResult;
  },

  /**
   * DELETE /uploads/anexo/:id
   * Remove um anexo pelo ID (apaga do banco e do disco).
   */
  async deleteUpload(id: string): Promise<void> {
    await api.delete(`/uploads/anexo/${id}`);
  },

  /**
   * GET /chamados/:chamadoId/anexos
   * Retorna todos os anexos vinculados a um chamado.
   */
  async getUploads(chamadoId: string): Promise<GetUploadsResponse> {
    const response = await api.get(`/chamados/${chamadoId}/anexos`);
    const data = response.data?.data ?? response.data;
    return data as GetUploadsResponse;
  },
};
