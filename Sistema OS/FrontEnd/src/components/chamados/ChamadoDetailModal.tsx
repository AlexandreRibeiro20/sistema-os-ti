import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Ticket, User, Wrench, Building2, Monitor, CalendarClock, FileText, Printer } from "lucide-react";
import type { Chamado } from "@/types";
import { PriorityBadge, StatusBadge } from "./Badges";
import { AnexoTimeline } from "@/components/anexos/AnexoTimeline";
import { FileUpload } from "@/components/upload/FileUpload";
import { useQueryClient } from "@tanstack/react-query";
import type { UploadedFile } from "@/services/uploads.service";
import { Button } from "@/components/ui/button";
import { generateFichaOSPDF } from "@/utils/pdfGenerator";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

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
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ChamadoDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chamado: Chamado | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ChamadoDetailModal: React.FC<ChamadoDetailModalProps> = ({
  open,
  onOpenChange,
  chamado,
}) => {
  const queryClient = useQueryClient();

  if (!chamado) return null;

  const handleUploadComplete = (files: UploadedFile[]) => {
    // Invalida a query de anexos para recarregar após upload
    queryClient.invalidateQueries({ queryKey: ["chamado-anexos", chamado.id] });
    queryClient.invalidateQueries({ queryKey: ["chamados"] });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 shrink-0">
                <Ticket className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-base font-bold leading-tight">
                  OS #{chamado.numero} — {chamado.titulo}
                </DialogTitle>
                <DialogDescription className="flex flex-wrap items-center gap-2 mt-1.5">
                  <StatusBadge value={chamado.status} />
                  <PriorityBadge value={chamado.prioridade} />
                  {chamado.categoria && (
                    <Badge variant="outline" className="text-xs">
                      {chamado.categoria.replace(/_/g, " ")}
                    </Badge>
                  )}
                </DialogDescription>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs mr-6 shrink-0"
              onClick={() => generateFichaOSPDF(chamado)}
            >
              <Printer className="h-3.5 w-3.5 text-primary" />
              Imprimir OS (PDF)
            </Button>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-2">
          {/* ── Coluna esquerda: detalhes ── */}
          <div className="lg:col-span-3 space-y-5">
            {/* Descrição */}
            <div className="rounded-xl border bg-muted/30 p-4 space-y-1">
              <div className="flex items-center gap-1.5 mb-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Descrição
                </span>
              </div>
              <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                {chamado.descricao}
              </p>
            </div>

            {/* Solução */}
            {(chamado as any).solucao && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-emerald-600 text-xs font-semibold uppercase tracking-wide">
                    ✅ Solução aplicada
                  </span>
                </div>
                <p className="text-sm text-emerald-800 whitespace-pre-wrap leading-relaxed">
                  {(chamado as any).solucao}
                </p>
              </div>
            )}

            {/* Metadados */}
            <div className="grid grid-cols-2 gap-4">
              <InfoRow icon={User} label="Solicitante" value={chamado.solicitante?.nome} />
              <InfoRow
                icon={Wrench}
                label="Técnico"
                value={chamado.tecnico?.nome ?? "Não atribuído"}
              />
              <InfoRow icon={Building2} label="Departamento" value={chamado.departamento?.nome} />
              <InfoRow
                icon={Monitor}
                label="Equipamento"
                value={
                  chamado.equipamento
                    ? `${chamado.equipamento.tipo} — ${(chamado.equipamento as any).patrimonio ?? ""}`
                    : undefined
                }
              />
              <InfoRow
                icon={CalendarClock}
                label="Aberto em"
                value={formatDate(chamado.dataAbertura)}
              />
              <InfoRow
                icon={CalendarClock}
                label="Fechado em"
                value={formatDate(chamado.dataConclusao)}
              />
            </div>

            {/* Upload de novos anexos */}
            <div className="space-y-2 pt-2 border-t">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Adicionar anexos
              </p>
              <FileUpload
                maxFiles={5}
                onUploadComplete={handleUploadComplete}
                chamadoId={chamado.id}
              />
            </div>
          </div>

          {/* ── Coluna direita: timeline de anexos ── */}
          <div className="lg:col-span-2">
            <AnexoTimeline chamadoId={chamado.id} chamadoNumero={chamado.numero} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChamadoDetailModal;
