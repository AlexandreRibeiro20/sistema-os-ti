import React, { useCallback, useRef, useState } from "react";
import { Upload, X, Loader2, Paperclip, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { uploadService, validateUploadFile } from "@/services/upload.service";
import type { UploadResult } from "@/services/upload.service";
import { UploadPreview } from "./UploadPreview";
import type { PreviewFile } from "./UploadPreview";
import { UploadProgress } from "./UploadProgress";
import type { UploadStatus } from "./UploadProgress";

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface FileEntry {
  id: string;
  file: File;
  status: UploadStatus;
  percent: number;
  result?: UploadResult;
  error?: string;
  previewUrl?: string;
}

interface FileUploadProps {
  /** Callback chamado após upload bem-sucedido */
  onUploadComplete?: (files: UploadResult[]) => void;
  /** Arquivos já salvos (exibidos em modo histórico) */
  existingFiles?: Array<{
    id: string;
    url: string;
    nomeOriginal?: string;
    mimeType?: string;
    tamanho?: number;
  }>;
  onRemoveExisting?: (id: string) => void;
  disabled?: boolean;
  maxFiles?: number;
  chamadoId?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

let counter = 0;
function uid() {
  return `fu-${++counter}-${Math.random().toString(36).slice(2, 7)}`;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export const FileUpload: React.FC<FileUploadProps> = ({
  onUploadComplete,
  existingFiles = [],
  onRemoveExisting,
  disabled = false,
  maxFiles = 5,
  chamadoId,
}) => {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Adicionar arquivos ────────────────────────────────────────────────────

  const addFiles = useCallback(
    (rawFiles: File[]) => {
      const active = entries.filter((e) => e.status !== "error").length;
      const slots = maxFiles - active;
      if (slots <= 0) {
        toast.error(`Limite de ${maxFiles} arquivos por envio`);
        return;
      }

      const toAdd = rawFiles.slice(0, slots);
      const newEntries: FileEntry[] = [];

      for (const file of toAdd) {
        const v = validateUploadFile(file);
        if (!v.valid) {
          toast.error(v.error, { description: file.name });
          continue;
        }
        const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
        newEntries.push({ id: uid(), file, status: "idle", percent: 0, previewUrl });
      }

      if (newEntries.length > 0) setEntries((prev) => [...prev, ...newEntries]);
    },
    [entries, maxFiles],
  );

  // ── Upload de uma entrada ─────────────────────────────────────────────────

  const uploadEntry = useCallback(
    async (entry: FileEntry): Promise<UploadResult | null> => {
      setEntries((p) =>
        p.map((e) => (e.id === entry.id ? { ...e, status: "uploading", percent: 2 } : e)),
      );

      try {
        const result = await uploadService.uploadChamado(
          entry.file,
          (pct) => {
            setEntries((p) =>
              p.map((e) =>
                e.id === entry.id && e.status === "uploading" ? { ...e, percent: pct } : e,
              ),
            );
          },
          chamadoId,
        );

        setEntries((p) =>
          p.map((e) => (e.id === entry.id ? { ...e, status: "done", percent: 100, result } : e)),
        );
        return result;
      } catch (err: any) {
        const msg = err?.response?.data?.message ?? err?.message ?? "Falha no upload";
        setEntries((p) =>
          p.map((e) => (e.id === entry.id ? { ...e, status: "error", error: msg } : e)),
        );
        return null;
      }
    },
    [chamadoId],
  );

  // ── Enviar todos pendentes / com erro ─────────────────────────────────────

  const handleUploadAll = useCallback(async () => {
    const queue = entries.filter((e) => e.status === "idle" || e.status === "error");
    if (queue.length === 0) return;

    const results = await Promise.all(queue.map(uploadEntry));
    const ok = results.filter(Boolean) as UploadResult[];
    const fail = results.filter((r) => !r).length;

    if (ok.length > 0) {
      onUploadComplete?.(ok);
      toast.success(
        `${ok.length} arquivo${ok.length > 1 ? "s" : ""} enviado${ok.length > 1 ? "s" : ""}`,
      );
    }
    if (fail > 0) toast.error(`${fail} arquivo${fail > 1 ? "s" : ""} falhou`);
  }, [entries, uploadEntry, onUploadComplete]);

  // ── Remover entrada local ─────────────────────────────────────────────────

  const removeEntry = useCallback((id: string) => {
    setEntries((p) => {
      const e = p.find((x) => x.id === id);
      if (e?.previewUrl) URL.revokeObjectURL(e.previewUrl);
      return p.filter((x) => x.id !== id);
    });
  }, []);

  // ── Drag & Drop ───────────────────────────────────────────────────────────

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!disabled) addFiles(Array.from(e.dataTransfer.files));
  };

  // ── Derivados ─────────────────────────────────────────────────────────────

  const pendingCount = entries.filter((e) => e.status === "idle").length;
  const uploadingCount = entries.filter((e) => e.status === "uploading").length;
  const doneCount = entries.filter((e) => e.status === "done").length;
  const isUploading = uploadingCount > 0;
  const hasQueue = pendingCount > 0 || entries.some((e) => e.status === "error");

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* ─── Zona de drop ─── */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`
          flex flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed
          min-h-[130px] px-4 py-6 cursor-pointer select-none transition-all duration-200
          ${disabled ? "opacity-50 cursor-not-allowed border-slate-200 bg-slate-50" : ""}
          ${
            isDragging
              ? "border-primary bg-primary/5 scale-[1.01] shadow-md"
              : "border-slate-200 bg-slate-50/80 hover:border-primary/50 hover:bg-primary/3"
          }
        `}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          className="hidden"
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
          disabled={disabled}
        />

        <div
          className={`p-3 rounded-full transition-colors ${isDragging ? "bg-primary/15" : "bg-slate-100"}`}
        >
          <Upload
            className={`h-6 w-6 transition-colors ${isDragging ? "text-primary" : "text-slate-400"}`}
          />
        </div>

        <div className="text-center">
          <p className="text-sm font-semibold text-slate-700">
            {isDragging ? "📂 Solte os arquivos aqui" : "Arraste ou clique para selecionar"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            JPG · PNG · WebP · PDF &nbsp;·&nbsp; máx. 10 MB por arquivo &nbsp;·&nbsp; até {maxFiles}{" "}
            arquivos
          </p>
        </div>

        {/* Mini stats */}
        {(doneCount > 0 || entries.length > 0) && (
          <div className="flex items-center gap-3 text-xs">
            {doneCount > 0 && (
              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {doneCount} enviado{doneCount > 1 ? "s" : ""}
              </span>
            )}
            {pendingCount > 0 && <span className="text-slate-500">{pendingCount} na fila</span>}
          </div>
        )}
      </div>

      {/* ─── Arquivos existentes (histórico) ─── */}
      {existingFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
            <Paperclip className="h-3.5 w-3.5" /> Anexos salvos
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {existingFiles.map((f) => (
              <UploadPreview
                key={f.id}
                file={{
                  id: f.id,
                  name: f.nomeOriginal ?? f.url.split("/").pop() ?? "arquivo",
                  size: f.tamanho ?? 0,
                  mimeType: f.mimeType ?? "application/octet-stream",
                  remoteUrl: f.url,
                }}
                onRemove={onRemoveExisting}
              />
            ))}
          </div>
        </div>
      )}

      {/* ─── Fila de novos arquivos ─── */}
      {entries.length > 0 && (
        <div className="space-y-3">
          {existingFiles.length > 0 && (
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
              <Upload className="h-3.5 w-3.5" /> Novos arquivos
            </p>
          )}

          {/* Grid de previews */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {entries.map((entry) => (
              <div key={entry.id} className="space-y-2">
                <UploadPreview
                  file={{
                    id: entry.id,
                    name: entry.file.name,
                    size: entry.file.size,
                    mimeType: entry.file.type,
                    previewUrl: entry.previewUrl,
                    remoteUrl: entry.result?.url,
                  }}
                  onRemove={entry.status !== "uploading" ? removeEntry : undefined}
                  disabled={entry.status === "uploading"}
                />
                {/* Progresso por arquivo */}
                <UploadProgress
                  filename={entry.file.name}
                  status={entry.status}
                  percent={entry.percent}
                  errorMessage={entry.error}
                  compact
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Botão de envio ─── */}
      {hasQueue && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleUploadAll}
          disabled={isUploading || disabled}
          className="w-full border-primary/30 text-primary hover:bg-primary/5 font-medium"
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Enviando {uploadingCount} arquivo{uploadingCount > 1 ? "s" : ""}...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Enviar {pendingCount + entries.filter((e) => e.status === "error").length} arquivo
              {pendingCount + entries.filter((e) => e.status === "error").length > 1 ? "s" : ""}
            </>
          )}
        </Button>
      )}

      {/* ─── Estado vazio ─── */}
      {entries.length === 0 && existingFiles.length === 0 && (
        <p className="text-center text-xs text-slate-400">Nenhum anexo adicionado</p>
      )}
    </div>
  );
};

export default FileUpload;
