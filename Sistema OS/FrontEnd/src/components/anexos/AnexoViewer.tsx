import React from "react";
import { X, Download, ExternalLink } from "lucide-react";
import { getBaseUrl } from "@/services/api";

interface AnexoViewerProps {
  open: boolean;
  onClose: () => void;
  url: string;
  filename: string;
  mimeType: string;
  sizeFormatted: string;
}

export const AnexoViewer: React.FC<AnexoViewerProps> = ({
  open,
  onClose,
  url,
  filename,
  mimeType,
  sizeFormatted,
}) => {
  if (!open) return null;

  const isImage = mimeType.startsWith("image/");
  const isPdf = mimeType === "application/pdf";
  const fullUrl = url.startsWith("http") ? url : `${getBaseUrl()}${url}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full max-h-[92vh] flex flex-col bg-slate-950 rounded-2xl overflow-hidden border border-white/10 shadow-2xl animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-900/80 backdrop-blur-sm">
          <div className="min-w-0 pr-4">
            <h3 className="text-sm font-semibold text-white truncate" title={filename}>
              {filename}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{sizeFormatted}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={fullUrl}
              download={filename}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              title="Baixar arquivo"
            >
              <Download className="h-4 w-4" />
            </a>
            <a
              href={fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              title="Abrir em nova guia"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-white/5 text-slate-300 hover:bg-red-500 hover:text-white transition-colors ml-2"
              title="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Viewer */}
        <div className="flex-1 bg-slate-950 flex items-center justify-center p-6 overflow-hidden min-h-[300px]">
          {isImage ? (
            <img
              src={fullUrl}
              alt={filename}
              className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-md animate-fade-in"
            />
          ) : isPdf ? (
            <iframe
              src={fullUrl}
              title={filename}
              className="w-full h-[65vh] border-0 rounded-lg bg-white"
            />
          ) : (
            <div className="text-center space-y-4 py-12">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center">
                <X className="h-8 w-8 text-slate-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Visualização não disponível</p>
                <p className="text-xs text-slate-400 mt-1">
                  Este tipo de arquivo ({mimeType}) não pode ser pré-visualizado diretamente.
                </p>
              </div>
              <a
                href={fullUrl}
                download={filename}
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 transition-colors rounded-xl shadow"
              >
                <Download className="mr-2 h-3.5 w-3.5" />
                Fazer Download
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnexoViewer;
