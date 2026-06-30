import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Paperclip, RefreshCw, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { anexosService } from "@/services/anexos.service";
import AnexoCard from "./AnexoCard";
import type { AnexoItem } from "./AnexoCard";

// ─── Timeline Skeleton ────────────────────────────────────────────────────────

function AnexoSkeleton() {
  return (
    <div className="flex items-start gap-4 rounded-xl border bg-muted/20 p-4 animate-pulse">
      <div className="w-8 h-8 rounded-full bg-muted shrink-0" />
      <div className="flex-1 space-y-2 pt-1">
        <div className="h-3.5 bg-muted rounded w-1/3" />
        <div className="h-3 bg-muted rounded w-1/4" />
        <div className="h-14 bg-muted rounded-lg w-full mt-2" />
      </div>
    </div>
  );
}

// ─── Componente Principal ─────────────────────────────────────────────────────

interface AnexoTimelineProps {
  chamadoId: string;
  chamadoNumero?: string;
}

export const AnexoTimeline: React.FC<AnexoTimelineProps> = ({ chamadoId, chamadoNumero }) => {
  const queryClient = useQueryClient();

  // GET: Buscar anexos do chamado
  const {
    data: anexos = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<AnexoItem[]>({
    queryKey: ["chamado-anexos", chamadoId],
    queryFn: () => anexosService.getByChamado(chamadoId),
    enabled: Boolean(chamadoId),
    staleTime: 30_000,
  });

  // DELETE: Remover anexo
  const deleteMutation = useMutation({
    mutationFn: (id: string) => anexosService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chamado-anexos", chamadoId] });
      queryClient.invalidateQueries({ queryKey: ["chamados"] });
      toast.success("Anexo removido com sucesso!");
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? err?.message ?? "Erro ao remover anexo";
      toast.error("Falha ao excluir anexo", { description: msg });
    },
  });

  const total = anexos.length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between bg-muted/30 rounded-xl p-3 border">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Paperclip className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Histórico de Anexos{chamadoNumero ? ` — OS #${chamadoNumero}` : ""}
            </h3>
            {!isLoading && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {total === 0
                  ? "Nenhum arquivo anexado"
                  : `${total} arquivo${total > 1 ? "s" : ""} registrado${total > 1 ? "s" : ""}`}
              </p>
            )}
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hover:bg-muted"
          onClick={() => refetch()}
          disabled={isFetching || isLoading}
          title="Atualizar histórico"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-muted-foreground ${isFetching ? "animate-spin" : ""}`}
          />
        </Button>
      </div>

      {/* Content Area */}
      {isLoading ? (
        <div className="space-y-4 relative">
          {/* Mock Timeline connector */}
          <div className="absolute left-[2.25rem] top-4 bottom-4 w-px bg-border/60" />
          {[1, 2, 3].map((i) => (
            <AnexoSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center rounded-xl border border-red-100 bg-red-50/50">
          <AlertCircle className="h-8 w-8 text-red-500" />
          <div>
            <p className="text-sm font-semibold text-red-700">Erro ao carregar anexos</p>
            <p className="text-xs text-red-500 mt-0.5">
              Não foi possível recuperar os arquivos enviados.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="border-red-200 hover:bg-red-50"
          >
            <RefreshCw className="mr-2 h-3.5 w-3.5 text-red-600" />
            Tentar novamente
          </Button>
        </div>
      ) : anexos.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center rounded-xl border-2 border-dashed border-border bg-muted/20">
          <div className="p-3.5 rounded-full bg-muted text-muted-foreground">
            <Paperclip className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground/90">Nenhum anexo no histórico</p>
            <p className="text-xs text-muted-foreground mt-1">
              Imagens ou PDFs podem ser adicionados ao criar ou editar o chamado.
            </p>
          </div>
        </div>
      ) : (
        <div className="relative space-y-4">
          {/* Vertical Timeline Bar */}
          <div className="absolute left-[1.375rem] top-2 bottom-6 w-px bg-border" />

          {anexos.map((anexo) => (
            <AnexoCard
              key={anexo.id}
              anexo={anexo}
              onDelete={(id) => deleteMutation.mutate(id)}
              isDeleting={deleteMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AnexoTimeline;
