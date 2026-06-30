import React from "react";
import { Badge } from "@/components/ui/badge";
import type { StatusEquipamento, TipoEquipamento } from "@/services/equipamentos.service";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  XCircle,
  Wrench,
  Trash2,
  Share,
  Monitor,
  Laptop,
  Printer,
  Network,
  Wifi,
  BatteryCharging,
  Server,
  Phone,
  Projector,
  Mouse,
  Keyboard,
  Cpu,
} from "lucide-react";

// ─── Status ───────────────────────────────────────────────────────────────────

const statusConfig: Record<
  StatusEquipamento,
  { label: string; className: string; icon: React.ElementType }
> = {
  ATIVO: {
    label: "Ativo",
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400",
    icon: CheckCircle2,
  },
  INATIVO: {
    label: "Inativo",
    className: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
    icon: XCircle,
  },
  EM_MANUTENCAO: {
    label: "Em manutenção",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-400",
    icon: Wrench,
  },
  DESCARTADO: {
    label: "Descartado",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-400",
    icon: Trash2,
  },
  EMPRESTADO: {
    label: "Emprestado",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-400",
    icon: Share,
  },
};

export function StatusEquipamentoBadge({ value }: { value: StatusEquipamento }) {
  const cfg = statusConfig[value] || {
    label: value,
    className: "bg-muted text-muted-foreground border-border",
    icon: CheckCircle2,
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

// ─── Tipo ────────────────────────────────────────────────────────────────────

export const tipoEquipamentoConfig: Record<
  TipoEquipamento,
  { label: string; icon: React.ElementType }
> = {
  COMPUTADOR: { label: "Desktop", icon: Monitor },
  NOTEBOOK: { label: "Notebook", icon: Laptop },
  IMPRESSORA: { label: "Impressora", icon: Printer },
  SWITCH: { label: "Switch", icon: Network },
  ROTEADOR: { label: "Roteador", icon: Wifi },
  NOBREAK: { label: "Nobreak", icon: BatteryCharging },
  MONITOR: { label: "Monitor", icon: Monitor },
  TECLADO: { label: "Teclado", icon: Keyboard },
  MOUSE: { label: "Mouse", icon: Mouse },
  SERVIDOR: { label: "Servidor", icon: Server },
  TELEFONE: { label: "Telefone IP", icon: Phone },
  PROJETOR: { label: "Projetor", icon: Projector },
  OUTRO: { label: "Outro", icon: Cpu },
};
