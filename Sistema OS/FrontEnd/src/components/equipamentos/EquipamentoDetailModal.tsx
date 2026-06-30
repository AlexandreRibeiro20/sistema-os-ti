import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Monitor,
  Hash,
  Package,
  Calendar,
  Building2,
  DollarSign,
  FileText,
  Wrench,
} from "lucide-react";
import type { Equipamento } from "@/services/equipamentos.service";
import { StatusEquipamentoBadge } from "./StatusEquipamentoBadge";
import { EquipamentoGaleria } from "./EquipamentoGaleria";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("pt-BR").format(new Date(iso));
}

function formatCurrency(val?: number | null) {
  if (val == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
}

const TIPO_LABELS: Record<string, string> = {
  COMPUTADOR: "🖥️ Computador",
  NOTEBOOK: "💻 Notebook",
  IMPRESSORA: "🖨️ Impressora",
  SWITCH: "🔀 Switch",
  ROTEADOR: "📡 Roteador",
  NOBREAK: "🔋 Nobreak",
  MONITOR: "🖥️ Monitor",
  TECLADO: "⌨️ Teclado",
  MOUSE: "🖱️ Mouse",
  SERVIDOR: "🗄️ Servidor",
  TELEFONE: "📞 Telefone",
  PROJETOR: "📽️ Projetor",
  OUTRO: "📦 Outro",
};

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value?: string | null;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[11px] text-slate-500 leading-none">{label}</p>
        <p className="text-sm font-medium text-slate-800 mt-0.5 break-words">{value}</p>
      </div>
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface EquipamentoDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  equipamento: Equipamento | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const EquipamentoDetailModal: React.FC<EquipamentoDetailModalProps> = ({
  open,
  onOpenChange,
  equipamento,
}) => {
  if (!equipamento) return null;

  const nome = `${equipamento.marca} ${equipamento.modelo}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 shrink-0">
              <Monitor className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base font-bold">{nome}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2 mt-1.5">
                <StatusEquipamentoBadge value={equipamento.status} />
                <Badge variant="outline" className="text-xs">
                  {TIPO_LABELS[equipamento.tipo] ?? equipamento.tipo}
                </Badge>
                {equipamento.patrimonio && (
                  <Badge variant="secondary" className="text-xs font-mono">
                    #{equipamento.patrimonio}
                  </Badge>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-2">
          {/* ── Coluna esquerda: informações ── */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Identificação
              </p>
              <InfoRow icon={Hash} label="Patrimônio" value={equipamento.patrimonio} />
              <InfoRow icon={Hash} label="Serial" value={equipamento.serial} />
              <InfoRow icon={Package} label="Tipo" value={TIPO_LABELS[equipamento.tipo]} />
              <InfoRow icon={Monitor} label="Marca / Modelo" value={nome} />
              <InfoRow
                icon={Building2}
                label="Departamento"
                value={equipamento.departamento?.nome}
              />
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Aquisição
              </p>
              <InfoRow
                icon={Calendar}
                label="Data de aquisição"
                value={formatDate(equipamento.dataAquisicao)}
              />
              <InfoRow
                icon={Calendar}
                label="Garantia até"
                value={formatDate(equipamento.garantiaAte)}
              />
              <InfoRow
                icon={DollarSign}
                label="Valor"
                value={formatCurrency(equipamento.valorAquisicao)}
              />
            </div>

            {(equipamento.especificacoes || equipamento.observacoes) && (
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
                {equipamento.especificacoes && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Wrench className="h-3.5 w-3.5 text-slate-400" />
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Especificações
                      </p>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {equipamento.especificacoes}
                    </p>
                  </div>
                )}
                {equipamento.observacoes && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <FileText className="h-3.5 w-3.5 text-slate-400" />
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Observações
                      </p>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {equipamento.observacoes}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Coluna direita: galeria ── */}
          <div className="lg:col-span-3">
            <EquipamentoGaleria equipamentoId={equipamento.id} equipamentoNome={nome} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EquipamentoDetailModal;
