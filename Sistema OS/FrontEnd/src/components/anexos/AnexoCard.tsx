import React, { useState } from "react";
import {
  FileText,
  ImageIcon,
  Download,
  Trash2,
  ExternalLink,
  HardDrive,
  Clock,
  User as UserIcon,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { getBaseUrl } from "@/services/api";
import AnexoViewer from "./AnexoViewer";

export interface AnexoItem {
  id: string;
  filename: string;
  url: string;
  size: number;
  mimeType: string;
  createdAt: string;
  uploadedBy?: {
    id: string;
    nome: string;
    avatar: string | null;
  } | null;
}

interface AnexoCardProps {
  anexo: AnexoItem;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number) {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

function formatTime(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function isImage(mime: string) {
  return mime.startsWith("image/");
}

function isPdf(mime: string) {
  return mime === "application/pdf";
}

const BASE_URL = getBaseUrl();

// ─── Componente ───────────────────────────────────────────────────────────────

export const AnexoCard: React.FC<AnexoCardProps> = ({ anexo, onDelete, isDeleting }) => {
  const { user: currentUser } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);

  const fullUrl = anexo.url.startsWith("http") ? anexo.url : `${BASE_URL}${anexo.url}`;
  const img = isImage(anexo.mimeType);
  const pdf = isPdf(anexo.mimeType);

  // Segurança: administrador, gestor ou o próprio criador do anexo podem deletar
  const canDelete =
    currentUser &&
    (currentUser.role.slug === "administrador" ||
      currentUser.role.slug === "gestor" ||
      (anexo.uploadedBy && anexo.uploadedBy.id === currentUser.id));

  return (
    <div className="group relative flex items-start gap-4 rounded-xl border bg-card text-card-foreground p-4 shadow-sm hover:shadow-md hover:border-border/80 transition-all duration-200">
      {/* Mini-avatar de quem anexou */}
      <div className="shrink-0 flex flex-col items-center">
        {anexo.uploadedBy?.avatar ? (
          <img
            src={
              anexo.uploadedBy.avatar.startsWith("http")
                ? anexo.uploadedBy.avatar
                : `${BASE_URL}${anexo.uploadedBy.avatar}`
            }
            alt={anexo.uploadedBy.nome}
            className="w-8 h-8 rounded-full object-cover ring-2 ring-muted"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-muted ring-2 ring-muted flex items-center justify-center text-[10px] font-semibold text-muted-foreground">
            {anexo.uploadedBy?.nome ? (
              getInitials(anexo.uploadedBy.nome)
            ) : (
              <UserIcon className="h-3 w-3 text-muted-foreground/80" />
            )}
          </div>
        )}
        <div className="w-0.5 bg-border/60 grow min-h-[40px] mt-2 group-last:hidden" />
      </div>

      {/* Info & Content */}
      <div className="flex-1 min-w-0">
        {/* Info do Uploader e Data */}
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-foreground/90 truncate">
            {anexo.uploadedBy?.nome || "Sistema"}
          </p>
          <span className="text-[10px] text-muted-foreground/80 tabular-nums">
            {formatDate(anexo.createdAt)} às {formatTime(anexo.createdAt)}
          </span>
        </div>

        <p className="text-[11px] text-muted-foreground/80 mt-0.5">Anexou o arquivo:</p>

        {/* Thumbnail Preview Area */}
        <div className="mt-2.5 flex items-center gap-3 rounded-lg border bg-muted/20 p-2.5">
          <div className="w-12 h-12 rounded-lg overflow-hidden border bg-muted flex items-center justify-center shrink-0">
            {img && !imgError ? (
              <img
                src={fullUrl}
                alt={anexo.filename}
                className="w-full h-full object-cover cursor-zoom-in"
                onClick={() => setViewerOpen(true)}
                onError={() => setImgError(true)}
              />
            ) : pdf ? (
              <FileText className="h-6 w-6 text-red-500" />
            ) : (
              <FileText className="h-6 w-6 text-muted-foreground" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p
              className="text-xs font-medium text-foreground truncate cursor-pointer hover:text-primary transition-colors"
              onClick={() => (img || pdf ? setViewerOpen(true) : window.open(fullUrl, "_blank"))}
              title={anexo.filename}
            >
              {anexo.filename}
            </p>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
              <HardDrive className="h-3 w-3" />
              {formatBytes(anexo.size)}
            </p>
          </div>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-2 mt-3 pt-2.5 border-t">
          {(img || pdf) && (
            <button
              type="button"
              onClick={() => setViewerOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted px-2 py-1 rounded-md transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
              Visualizar
            </button>
          )}

          <a
            href={fullUrl}
            download={anexo.filename}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:bg-primary/5 px-2 py-1 rounded-md transition-colors"
          >
            <Download className="h-3 w-3" />
            Download
          </a>

          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  disabled={isDeleting}
                  className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-red-500 hover:bg-red-50 px-2 py-1 rounded-md transition-colors disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" />
                  Remover
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remover anexo?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação é irreversível. O arquivo <strong>{anexo.filename}</strong> será
                    apagado permanentemente do servidor.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(anexo.id)}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    Excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {(img || pdf) && (
        <AnexoViewer
          open={viewerOpen}
          onClose={() => setViewerOpen(false)}
          url={anexo.url}
          filename={anexo.filename}
          mimeType={anexo.mimeType}
          sizeFormatted={formatBytes(anexo.size)}
        />
      )}
    </div>
  );
};

export default AnexoCard;
