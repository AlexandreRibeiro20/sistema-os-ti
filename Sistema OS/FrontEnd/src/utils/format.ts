import type { Prioridade, StatusChamado } from "@/types";

export const prioridadeLabel: Record<Prioridade, string> = {
  BAIXA: "Baixa",
  MEDIA: "Média",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

export const statusLabel: Record<StatusChamado, string> = {
  ABERTO: "Aberto",
  EM_ANDAMENTO: "Em andamento",
  AGUARDANDO_PECA: "Aguard. Peça",
  AGUARDANDO_USUARIO: "Aguard. Usuário",
  FINALIZADO: "Finalizado",
  CANCELADO: "Cancelado",
};

export const prioridadeClasses: Record<Prioridade, string> = {
  BAIXA: "bg-info/10 text-info border-info/20",
  MEDIA: "bg-warning/15 text-warning border-warning/30",
  ALTA: "bg-primary/10 text-primary border-primary/20",
  URGENTE: "bg-destructive/10 text-destructive border-destructive/20",
};

export const statusClasses: Record<StatusChamado, string> = {
  ABERTO: "bg-info/10 text-info border-info/20",
  EM_ANDAMENTO: "bg-primary/10 text-primary border-primary/20",
  AGUARDANDO_PECA: "bg-warning/15 text-warning border-warning/30",
  AGUARDANDO_USUARIO: "bg-warning/15 text-warning border-warning/30",
  FINALIZADO: "bg-success/10 text-success border-success/20",
  CANCELADO: "bg-destructive/10 text-destructive border-destructive/20",
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "agora";
  if (mins < 60) return `${mins} min atrás`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  return `${days}d atrás`;
}
