import React from "react";
import { CheckCircle2, AlertCircle, Loader2, Upload } from "lucide-react";

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type UploadStatus = "idle" | "uploading" | "done" | "error";

interface UploadProgressProps {
  /** Nome do arquivo */
  filename: string;
  /** Status atual do upload */
  status: UploadStatus;
  /** 0–100 */
  percent?: number;
  /** Mensagem de erro (quando status === 'error') */
  errorMessage?: string;
  /** Mostrar barra de progresso inline (sem label de filename) */
  compact?: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  UploadStatus,
  {
    label: string;
    color: string;
    barColor: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  idle: {
    label: "Aguardando",
    color: "text-slate-500",
    barColor: "bg-slate-300",
    Icon: Upload,
  },
  uploading: {
    label: "Enviando",
    color: "text-primary",
    barColor: "bg-primary",
    Icon: Loader2,
  },
  done: {
    label: "Concluído",
    color: "text-emerald-600",
    barColor: "bg-emerald-500",
    Icon: CheckCircle2,
  },
  error: {
    label: "Erro",
    color: "text-red-500",
    barColor: "bg-red-500",
    Icon: AlertCircle,
  },
};

// ─── Componente ───────────────────────────────────────────────────────────────

/**
 * UploadProgress — exibe o progresso de upload de um único arquivo com:
 * - barra de progresso colorida por status
 * - porcentagem numérica
 * - ícone e label de status (Enviando / Concluído / Erro)
 * - mensagem de erro opcional
 */
export const UploadProgress: React.FC<UploadProgressProps> = ({
  filename,
  status,
  percent = 0,
  errorMessage,
  compact = false,
}) => {
  const { label, color, barColor, Icon } = STATUS_CONFIG[status];
  const displayPercent = status === "done" ? 100 : status === "error" ? percent : percent;

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${displayPercent}%` }}
          />
        </div>
        <span className={`text-xs font-medium tabular-nums ${color}`}>{displayPercent}%</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Header: nome + status */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700 truncate flex-1" title={filename}>
          {filename}
        </p>
        <div className={`flex items-center gap-1.5 shrink-0 ${color}`}>
          <Icon className={`h-4 w-4 ${status === "uploading" ? "animate-spin" : ""}`} />
          <span className="text-xs font-semibold">{label}</span>
        </div>
      </div>

      {/* Barra de progresso */}
      <div className="relative h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${barColor} ${
            status === "uploading"
              ? "after:absolute after:inset-0 after:animate-pulse after:rounded-full after:bg-white/20"
              : ""
          }`}
          style={{ width: `${displayPercent}%` }}
        />
      </div>

      {/* Porcentagem + mensagem */}
      <div className="flex items-center justify-between">
        {errorMessage && status === "error" ? (
          <p className="text-xs text-red-500 flex items-center gap-1">
            <AlertCircle className="h-3 w-3 shrink-0" />
            {errorMessage}
          </p>
        ) : (
          <span />
        )}
        <span className={`text-xs font-semibold tabular-nums ml-auto ${color}`}>
          {displayPercent}%
        </span>
      </div>
    </div>
  );
};

export default UploadProgress;
