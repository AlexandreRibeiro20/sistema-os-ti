import React, { useCallback, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ImageIcon,
  FileText,
  Upload,
  Trash2,
  Download,
  Camera,
  FolderOpen,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  Eye,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { equipamentoArquivosService } from "@/services/equipamento-arquivos.service";
import { UPLOAD_LIMITS, uploadsService } from "@/services/uploads.service";
import type { Anexo } from "@/types";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function isImg(mime?: string) {
  return !!mime?.startsWith("image/");
}
function isPdf(mime?: string) {
  return mime === "application/pdf";
}

function getMimeColor(mime?: string) {
  if (isImg(mime)) return "bg-blue-100 text-blue-700";
  if (isPdf(mime)) return "bg-red-100 text-red-700";
  return "bg-slate-100 text-slate-600";
}

function getMimeLabel(mime?: string) {
  if (!mime) return "—";
  if (isImg(mime)) return mime.split("/")[1]?.toUpperCase();
  if (isPdf(mime)) return "PDF";
  return mime.split("/")[1]?.toUpperCase() ?? "DOC";
}

// ─── FotoHero ─────────────────────────────────────────────────────────────────

interface FotoHeroProps {
  fotoUrl?: string | null;
  equipamentoId: string;
  onFotoUpdated: () => void;
  disabled?: boolean;
}

function FotoHero({ fotoUrl, equipamentoId, onFotoUpdated, disabled }: FotoHeroProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fullUrl = fotoUrl ? equipamentoArquivosService.fullUrl(fotoUrl) : null;

  const handleFotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const v = uploadsService.validate(file, { maxSize: UPLOAD_LIMITS.maxSize });
    if (!v.valid) {
      toast.error(v.error);
      return;
    }

    setUploading(true);
    try {
      await equipamentoArquivosService.uploadFoto(equipamentoId, file);
      toast.success("Foto atualizada com sucesso!");
      onFotoUpdated();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Erro ao enviar foto");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="relative group">
      <div
        className={`
          relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-dashed
          flex items-center justify-center cursor-pointer transition-all duration-200
          ${
            fullUrl
              ? "border-transparent"
              : "border-slate-200 bg-slate-50 hover:border-primary/40 hover:bg-primary/5"
          }
        `}
        onClick={() => !disabled && inputRef.current?.click()}
      >
        {fullUrl ? (
          <>
            <img
              src={fullUrl}
              alt="Foto do equipamento"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            {/* Overlay hover */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-200 flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center gap-1 text-white">
                <Camera className="h-7 w-7" />
                <span className="text-xs font-semibold">Alterar foto</span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 py-8 px-4 text-center">
            <div className="p-4 rounded-full bg-slate-100">
              <Camera className="h-8 w-8 text-slate-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-600">Adicionar foto principal</p>
              <p className="text-xs text-slate-400 mt-0.5">JPG, PNG ou WebP · máx. 10MB</p>
            </div>
            {!disabled && (
              <Button variant="outline" size="sm" type="button">
                <Upload className="mr-2 h-3.5 w-3.5" />
                Selecionar foto
              </Button>
            )}
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-2xl">
            <div className="flex flex-col items-center gap-2 text-white">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="text-sm font-medium">Enviando...</span>
            </div>
          </div>
        )}
      </div>

      {/* Badges */}
      {fullUrl && (
        <div className="absolute top-2 left-2 flex gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full bg-primary/90 text-white shadow">
            <Star className="h-3 w-3" /> Foto principal
          </span>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={handleFotoChange}
        disabled={disabled || uploading}
      />
    </div>
  );
}

// ─── DocumentCard ─────────────────────────────────────────────────────────────

interface DocumentCardProps {
  anexo: Anexo;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

function DocumentCard({ anexo, onDelete, isDeleting }: DocumentCardProps) {
  const [imgErr, setImgErr] = useState(false);
  const fullUrl = equipamentoArquivosService.fullUrl(anexo.url);
  const img = isImg(anexo.mimeType);
  const pdf = isPdf(anexo.mimeType);

  return (
    <div className="group relative rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-200">
      {/* Thumbnail */}
      <div className="relative aspect-square bg-slate-50 flex items-center justify-center overflow-hidden">
        {img && !imgErr ? (
          <img
            src={fullUrl}
            alt={anexo.nomeOriginal}
            className="w-full h-full object-cover"
            onError={() => setImgErr(true)}
          />
        ) : pdf ? (
          <div className="flex flex-col items-center gap-1">
            <FileText className="h-12 w-12 text-red-400" />
            <span className="text-xs font-bold text-red-500">PDF</span>
          </div>
        ) : (
          <ImageIcon className="h-12 w-12 text-slate-300" />
        )}

        {/* MIME badge */}
        <span
          className={`absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${getMimeColor(anexo.mimeType)}`}
        >
          {getMimeLabel(anexo.mimeType)}
        </span>

        {/* Hover actions overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-full bg-white/90 text-slate-700 hover:bg-white hover:text-primary transition-colors shadow"
            title="Visualizar"
            onClick={(e) => e.stopPropagation()}
          >
            <Eye className="h-4 w-4" />
          </a>
          <a
            href={fullUrl}
            download={anexo.nomeOriginal}
            className="p-2 rounded-full bg-white/90 text-slate-700 hover:bg-white hover:text-emerald-600 transition-colors shadow"
            title="Download"
            onClick={(e) => e.stopPropagation()}
          >
            <Download className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => onDelete(anexo.id)}
            disabled={isDeleting}
            className="p-2 rounded-full bg-white/90 text-slate-700 hover:bg-white hover:text-red-600 transition-colors shadow disabled:opacity-50"
            title="Excluir"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-2.5">
        <p className="text-xs font-medium text-slate-700 truncate" title={anexo.nomeOriginal}>
          {anexo.nomeOriginal}
        </p>
        <p className="text-[10px] text-slate-400 mt-0.5">
          {formatBytes(anexo.tamanho)} · {formatDate(anexo.createdAt)}
        </p>
      </div>
    </div>
  );
}

// ─── Upload zona simples ───────────────────────────────────────────────────────

interface UploadZoneProps {
  equipamentoId: string;
  onUploaded: () => void;
  disabled?: boolean;
}

function UploadZone({ equipamentoId, onUploaded, disabled }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = async (files: File[]) => {
    const valid: File[] = [];
    for (const f of files) {
      const v = uploadsService.validate(f);
      if (!v.valid) {
        toast.error(v.error, { description: f.name });
        continue;
      }
      valid.push(f);
    }
    if (valid.length === 0) return;

    setUploading(true);
    setProgress(0);
    try {
      const res = await equipamentoArquivosService.uploadDocumentos(
        equipamentoId,
        valid,
        setProgress,
      );
      toast.success(`${res.anexos.length} arquivo(s) enviado(s) com sucesso`);
      onUploaded();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Erro ao enviar arquivos");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (!disabled) upload(Array.from(e.dataTransfer.files));
      }}
      onClick={() => !disabled && !uploading && inputRef.current?.click()}
      className={`
        flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed
        min-h-[100px] p-4 text-center cursor-pointer transition-all duration-200 select-none
        ${disabled ? "opacity-50 cursor-not-allowed border-slate-200 bg-slate-50" : ""}
        ${
          isDragging
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-slate-200 bg-slate-50 hover:border-primary/50 hover:bg-slate-50/80"
        }
      `}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={UPLOAD_LIMITS.acceptString}
        className="hidden"
        onChange={(e) => {
          upload(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
        disabled={disabled || uploading}
      />

      {uploading ? (
        <>
          <Loader2 className="h-6 w-6 text-primary animate-spin" />
          <div className="w-full max-w-[180px]">
            <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-primary mt-1 animate-pulse">Enviando... {progress}%</p>
          </div>
        </>
      ) : (
        <>
          <div
            className={`p-2.5 rounded-full transition-colors ${isDragging ? "bg-primary/10" : "bg-slate-100"}`}
          >
            <FolderOpen className={`h-5 w-5 ${isDragging ? "text-primary" : "text-slate-400"}`} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-600">
              {isDragging ? "Solte os arquivos" : "Arraste ou clique para adicionar documentos"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Nota fiscal, manual, fotos · JPG, PNG, WebP, PDF · máx. 10MB
            </p>
          </div>
        </>
      )}
    </div>
  );
}

// ─── EquipamentoGaleria (componente principal) ────────────────────────────────

interface EquipamentoGaleriaProps {
  equipamentoId: string;
  equipamentoNome?: string;
  disabled?: boolean;
}

export const EquipamentoGaleria: React.FC<EquipamentoGaleriaProps> = ({
  equipamentoId,
  equipamentoNome,
  disabled = false,
}) => {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["equipamento-arquivos", equipamentoId],
    queryFn: () => equipamentoArquivosService.getArquivos(equipamentoId),
    enabled: Boolean(equipamentoId),
    staleTime: 30_000,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => equipamentoArquivosService.removeAnexo(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipamento-arquivos", equipamentoId] });
      queryClient.invalidateQueries({ queryKey: ["equipamentos"] });
      toast.success("Arquivo removido com sucesso");
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? "Erro ao remover arquivo");
    },
  });

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["equipamento-arquivos", equipamentoId] });
    queryClient.invalidateQueries({ queryKey: ["equipamentos"] });
  }, [queryClient, equipamentoId]);

  const anexos: Anexo[] = data?.anexos ?? [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <ImageIcon className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Fotos & Documentos
              {equipamentoNome && (
                <span className="text-slate-400 font-normal"> — {equipamentoNome}</span>
              )}
            </h3>
            {!isLoading && (
              <p className="text-xs text-slate-500">
                {anexos.length === 0
                  ? "Nenhum documento anexado"
                  : `${anexos.length} documento${anexos.length > 1 ? "s" : ""}`}
              </p>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Foto principal */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
          <Camera className="h-3.5 w-3.5" /> Foto principal
        </p>
        {isLoading ? (
          <div className="w-full aspect-video rounded-2xl bg-slate-100 animate-pulse" />
        ) : (
          <FotoHero
            fotoUrl={data?.foto}
            equipamentoId={equipamentoId}
            onFotoUpdated={invalidate}
            disabled={disabled}
          />
        )}
      </div>

      {/* Documentos */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
          <FolderOpen className="h-3.5 w-3.5" /> Documentos e arquivos
        </p>

        {isError ? (
          <div className="flex flex-col items-center gap-2 py-6 rounded-xl border border-red-100 bg-red-50">
            <AlertCircle className="h-7 w-7 text-red-400" />
            <p className="text-sm text-red-600 font-medium">Erro ao carregar arquivos</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-2 h-3.5 w-3.5" /> Tentar novamente
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-slate-100 animate-pulse">
                <div className="aspect-square bg-slate-200 rounded-t-xl" />
                <div className="p-2.5 space-y-1.5">
                  <div className="h-3 bg-slate-200 rounded w-3/4" />
                  <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Upload zone */}
            {!disabled && <UploadZone equipamentoId={equipamentoId} onUploaded={invalidate} />}

            {/* Galeria grid */}
            {anexos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {anexos.map((anexo) => (
                  <DocumentCard
                    key={anexo.id}
                    anexo={anexo}
                    onDelete={(id) => deleteMutation.mutate(id)}
                    isDeleting={deleteMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              !disabled && (
                <div className="flex flex-col items-center gap-3 py-8 text-center rounded-xl border-2 border-dashed border-slate-100 bg-slate-50/50">
                  <div className="p-3 rounded-full bg-slate-100">
                    <FolderOpen className="h-6 w-6 text-slate-300" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500">Nenhum documento</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Adicione nota fiscal, manual ou fotos adicionais
                    </p>
                  </div>
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EquipamentoGaleria;
