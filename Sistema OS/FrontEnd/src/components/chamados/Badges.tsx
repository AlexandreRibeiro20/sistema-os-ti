import { Badge } from "@/components/ui/badge";
import type { Prioridade, StatusChamado } from "@/types";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  Minus,
  Package,
  UserCheck,
  XCircle,
  Zap,
} from "lucide-react";

// ─── Prioridade ───────────────────────────────────────────────────────────────

const prioridadeConfig: Record<
  Prioridade,
  { label: string; className: string; icon: React.ElementType }
> = {
  BAIXA: {
    label: "Baixa",
    className: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
    icon: ArrowDown,
  },
  MEDIA: {
    label: "Média",
    className: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950 dark:text-blue-400",
    icon: Minus,
  },
  ALTA: {
    label: "Alta",
    className:
      "bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950 dark:text-orange-400",
    icon: ArrowUp,
  },
  URGENTE: {
    label: "Urgente",
    className:
      "bg-red-50 text-red-600 border-red-200 dark:bg-red-950 dark:text-red-400 font-semibold",
    icon: Zap,
  },
};

// ─── Status ───────────────────────────────────────────────────────────────────

const statusConfig: Record<
  StatusChamado,
  { label: string; className: string; icon: React.ElementType }
> = {
  ABERTO: {
    label: "Aberto",
    className: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-400",
    icon: Circle,
  },
  EM_ANDAMENTO: {
    label: "Em andamento",
    className:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-400",
    icon: Clock,
  },
  AGUARDANDO_PECA: {
    label: "Aguard. Peça",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-400",
    icon: Package,
  },
  AGUARDANDO_USUARIO: {
    label: "Aguard. Usuário",
    className:
      "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-400",
    icon: UserCheck,
  },
  FINALIZADO: {
    label: "Finalizado",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400",
    icon: CheckCircle2,
  },
  CANCELADO: {
    label: "Cancelado",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-400",
    icon: XCircle,
  },
};

// ─── Components ───────────────────────────────────────────────────────────────

export function PriorityBadge({ value }: { value: Prioridade }) {
  const cfg = prioridadeConfig[value] ?? {
    label: value,
    className: "bg-muted text-muted-foreground border-border",
    icon: AlertCircle,
  };
  const Icon = cfg.icon;

  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1 text-xs px-2 py-0.5 transition-colors",
        cfg.className,
      )}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </Badge>
  );
}

export function StatusBadge({ value }: { value: StatusChamado }) {
  const cfg = statusConfig[value] ?? {
    label: value,
    className: "bg-muted text-muted-foreground border-border",
    icon: AlertTriangle,
  };
  const Icon = cfg.icon;

  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1 text-xs px-2 py-0.5 transition-colors",
        cfg.className,
      )}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </Badge>
  );
}

// Re-exporta aliases para compatibilidade
export const StatusBadgeComponent = StatusBadge;
export const PrioridadeBadge = PriorityBadge;
