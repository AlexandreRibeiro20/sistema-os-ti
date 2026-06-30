import api from "./api";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface UploadedFile {
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

export const UPLOAD_LIMITS = {
  maxSize: 10 * 1024 * 1024, // 10MB
  maxSizeAvatar: 2 * 1024 * 1024, // 2MB
  acceptedTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"],
  acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".pdf"],
  acceptString: ".jpg,.jpeg,.png,.webp,.pdf",
};

// ─── Service ─────────────────────────────────────────────────────────────────

export const uploadsService = {
  /** POST /uploads/chamados — faz upload de um arquivo para chamados */
  async uploadChamadoFile(file: File): Promise<UploadedFile> {
    const form = new FormData();
    form.append("file", file);
    const res = await api.post("/uploads/chamados", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data ?? res.data;
  },

  /** POST /uploads/equipamentos — faz upload de arquivo para equipamentos */
  async uploadEquipamentoFile(file: File): Promise<UploadedFile> {
    const form = new FormData();
    form.append("file", file);
    const res = await api.post("/uploads/equipamentos", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data ?? res.data;
  },

  /** POST /uploads/avatar — faz upload de avatar */
  async uploadAvatar(file: File): Promise<UploadedFile> {
    const form = new FormData();
    form.append("file", file);
    const res = await api.post("/uploads/avatar", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data ?? res.data;
  },

  /** DELETE /uploads/anexo/:id — remove um anexo */
  async removeAnexo(id: string): Promise<void> {
    await api.delete(`/uploads/anexo/${id}`);
  },

  /** Valida um arquivo antes do upload (client-side) */
  validate(
    file: File,
    opts = { maxSize: UPLOAD_LIMITS.maxSize },
  ): { valid: boolean; error?: string } {
    if (!UPLOAD_LIMITS.acceptedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `Tipo inválido: ${file.type}. Aceitos: JPG, PNG, WebP, PDF`,
      };
    }
    if (file.size > opts.maxSize) {
      const mb = (opts.maxSize / 1024 / 1024).toFixed(0);
      return { valid: false, error: `Arquivo muito grande. Limite: ${mb}MB` };
    }
    return { valid: true };
  },
};
