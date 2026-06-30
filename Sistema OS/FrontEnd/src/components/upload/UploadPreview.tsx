import React, { useState } from "react";
import { FileText, ImageIcon, X, ZoomIn, ExternalLink } from "lucide-react";
import { getBaseUrl } from "@/services/api";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface PreviewFile {
  /** ID local (antes do upload) ou ID do banco (após salvo) */
  id: string;
  file?: File;
  /** Blob URL para imagens locais ou URL do servidor para arquivos salvos */
  previewUrl?: string;
  /** URL permanente (após upload concluído) */
  remoteUrl?: string;
  name: string;
  size: number;
  mimeType: string;
}

interface UploadPreviewProps {
  file: PreviewFile;
  /** Exibe botão X para remover */
  onRemove?: (id: string) => void;
  /** Modo compacto (sem nome/tamanho) */
  compact?: boolean;
  disabled?: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

function isImage(mime: string) {
  return mime.startsWith("image/");
}

function isPdf(mime: string) {
  return mime === "application/pdf";
}

// ─── Componente ───────────────────────────────────────────────────────────────

/**
 * UploadPreview — exibe miniatura de imagem ou ícone de PDF para um arquivo,
 * antes ou depois do upload. Suporta zoom (lightbox simples) em imagens.
 */
export const UploadPreview: React.FC<UploadPreviewProps> = ({
  file,
  onRemove,
  compact = false,
  disabled = false,
}) => {
  const [lightbox, setLightbox] = useState(false);
  const [imgError, setImgError] = useState(false);

  const displayUrl = file.remoteUrl
    ? file.remoteUrl.startsWith("http")
      ? file.remoteUrl
      : `${getBaseUrl()}${file.remoteUrl}`
    : file.previewUrl;

  const img = isImage(file.mimeType);
  const pdf = isPdf(file.mimeType);

  return (
    <>
      {/* Card */}
      <div
        className={`
          group relative rounded-xl border border-slate-200 bg-white overflow-hidden
          shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200
          ${compact ? "w-16 h-16" : "w-full"}
        `}
      >
        {/* Thumbnail */}
        <div
          className={`relative bg-slate-50 flex items-center justify-center overflow-hidden
            ${compact ? "w-16 h-16" : "aspect-video"}`}
        >
          {img && displayUrl && !imgError ? (
            <img
              src={displayUrl}
              alt={file.name}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : pdf ? (
            <div className="flex flex-col items-center gap-1 py-3">
              <FileText className={`text-red-400 ${compact ? "h-7 w-7" : "h-10 w-10"}`} />
              {!compact && (
                <span className="text-xs font-bold text-red-500 uppercase tracking-wide">PDF</span>
              )}
            </div>
          ) : (
            <ImageIcon className={`text-slate-300 ${compact ? "h-7 w-7" : "h-10 w-10"}`} />
          )}

          {/* Hover overlay */}
          {!compact && (
            <div
              className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-all duration-200
                flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100"
            >
              {img && displayUrl && !imgError && (
                <button
                  type="button"
                  onClick={() => setLightbox(true)}
                  className="p-2 rounded-full bg-white/90 text-slate-700 hover:bg-white hover:text-primary shadow transition-colors"
                  title="Ampliar"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              )}
              {displayUrl && (
                <a
                  href={displayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full bg-white/90 text-slate-700 hover:bg-white hover:text-emerald-600 shadow transition-colors"
                  title="Abrir"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Info (modo normal) */}
        {!compact && (
          <div className="p-2.5">
            <p className="text-xs font-medium text-slate-700 truncate" title={file.name}>
              {file.name}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">{formatBytes(file.size)}</p>
          </div>
        )}

        {/* Botão remover */}
        {onRemove && !disabled && (
          <button
            type="button"
            onClick={() => onRemove(file.id)}
            className={`
              absolute top-1.5 right-1.5 p-1 rounded-full bg-white/90 text-slate-500
              hover:bg-red-500 hover:text-white shadow transition-all
              opacity-0 group-hover:opacity-100
            `}
            title="Remover"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && displayUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setLightbox(false)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={displayUrl}
              alt={file.name}
              className="w-full h-full object-contain rounded-xl shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <p className="absolute bottom-3 left-1/2 -translate-x-1/2 text-xs text-white/70 bg-black/40 px-3 py-1 rounded-full backdrop-blur-sm">
              {file.name} · {formatBytes(file.size)}
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default UploadPreview;
