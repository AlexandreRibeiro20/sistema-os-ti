import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { chamadosService } from "../services/chamados.service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Chamado, StatusChamado, Prioridade } from "@/types";
import { PriorityBadge } from "@/components/chamados/Badges";
import { statusLabel } from "@/utils/format";
import { GripVertical, User, AlertCircle, RefreshCw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/kanban")({
  head: () => ({ meta: [{ title: "Kanban · Sistema de OS" }] }),
  component: KanbanPage,
});

const colunas: { key: StatusChamado; tone: string }[] = [
  { key: "ABERTO", tone: "border-info/40" },
  { key: "EM_ANDAMENTO", tone: "border-primary/40" },
  { key: "AGUARDANDO_PECA", tone: "border-warning/40" },
  { key: "AGUARDANDO_USUARIO", tone: "border-amber-400/40" },
  { key: "FINALIZADO", tone: "border-success/40" },
];

function KanbanPage() {
  const queryClient = useQueryClient();

  // States para filtros e busca
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");

  // States para Drag and Drop
  const [items, setItems] = useState<Chamado[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<StatusChamado | null>(null);

  // TanStack Query para carregar os chamados ativos
  const {
    data: paginatedData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["chamados-kanban"],
    queryFn: () => chamadosService.getAll({ limit: 100 }), // Limite alto para cobrir o Kanban
    retry: 2,
    refetchInterval: 30000, // Atualiza automaticamente a cada 30 segundos
  });

  // Sincroniza os itens locais com os dados carregados da API
  useEffect(() => {
    if (paginatedData?.data) {
      // Filtramos chamados cancelados para não aparecerem no Kanban
      const activeChamados = paginatedData.data.filter((c) => c.status !== "CANCELADO");
      setItems(activeChamados);
    }
  }, [paginatedData]);

  // Mutação para atualizar o status do chamado no backend
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: StatusChamado }) =>
      chamadosService.update(id, { status }),
    onSuccess: (updatedChamado) => {
      // Invalida a query do Kanban para manter sincronizado com o servidor
      queryClient.invalidateQueries({ queryKey: ["chamados-kanban"] });
      toast.success(
        `Chamado ${updatedChamado.numero} movido para ${statusLabel[updatedChamado.status]}`,
      );
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || "Erro ao atualizar chamado no servidor.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
      // Reverte a alteração otimista recarregando a query
      refetch();
    },
  });

  // Filtra os chamados de acordo com a busca e filtros selecionados
  const filteredItems = useMemo(() => {
    let result = [...items];

    // Filtro por texto
    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.numero.toLowerCase().includes(term) ||
          c.titulo.toLowerCase().includes(term) ||
          c.descricao.toLowerCase().includes(term) ||
          (c.solicitante?.nome && c.solicitante.nome.toLowerCase().includes(term)),
      );
    }

    // Filtro por prioridade
    if (priorityFilter !== "all") {
      result = result.filter((c) => c.prioridade === priorityFilter);
    }

    return result;
  }, [items, search, priorityFilter]);

  // Executado quando um card é solto em uma coluna
  function onDrop(status: StatusChamado) {
    if (!dragId) return;

    const chamado = items.find((c) => c.id === dragId);
    if (!chamado) return;

    // Se o status for o mesmo, não faz nada
    if (chamado.status === status) {
      setDragId(null);
      setOverCol(null);
      return;
    }

    // 1. Atualização Otimista local
    setItems((prev) => prev.map((c) => (c.id === dragId ? { ...c, status } : c)));

    // 2. Disparar chamada de API em background
    updateStatusMutation.mutate({ id: dragId, status });

    setDragId(null);
    setOverCol(null);
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kanban</h1>
          <p className="text-sm text-muted-foreground">
            Gerenciamento visual do fluxo de atendimento
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            refetch().then(() => toast.success("Kanban atualizado!"));
          }}
          disabled={isFetching}
        >
          <RefreshCw className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")} />
          Atualizar
        </Button>
      </div>

      {/* Barra de Filtros */}
      <Card className="p-4 flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por número, título, solicitante..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Prioridade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as Prioridades</SelectItem>
            <SelectItem value="BAIXA">Baixa</SelectItem>
            <SelectItem value="MEDIA">Média</SelectItem>
            <SelectItem value="ALTA">Alta</SelectItem>
            <SelectItem value="URGENTE">Urgente</SelectItem>
          </SelectContent>
        </Select>
      </Card>

      {/* Renderização de Estados de Erro */}
      {isError && (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-destructive/20 bg-destructive/5">
          <AlertCircle className="h-10 w-10 text-destructive mb-3" />
          <h3 className="font-semibold text-lg text-destructive">Erro ao carregar chamados</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            {error instanceof Error
              ? error.message
              : "Não foi possível carregar os chamados no quadro."}
          </p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            Tentar Novamente
          </Button>
        </Card>
      )}

      {/* Quadro Kanban */}
      {!isError && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 overflow-x-auto pb-4">
          {colunas.map((col) => {
            const list = isLoading ? [] : filteredItems.filter((c) => c.status === col.key);

            return (
              <div
                key={col.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOverCol(col.key);
                }}
                onDragLeave={() => setOverCol(null)}
                onDrop={() => onDrop(col.key)}
                className={cn(
                  "flex flex-col rounded-xl border-2 border-dashed bg-muted/30 p-3 min-w-[220px] transition-colors min-h-[500px]",
                  col.tone,
                  overCol === col.key && "bg-muted/70 border-primary/50",
                )}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {statusLabel[col.key]}
                  </h3>
                  <Badge variant="secondary" className="text-xs font-semibold">
                    {isLoading ? "..." : list.length}
                  </Badge>
                </div>

                <div className="flex flex-col gap-2 flex-1">
                  {isLoading
                    ? // Skeletons de carregamento
                      Array.from({ length: 3 }).map((_, idx) => (
                        <Card key={idx} className="p-3 space-y-3">
                          <div className="flex justify-between">
                            <Skeleton className="h-4 w-16" />
                            <Skeleton className="h-4 w-4" />
                          </div>
                          <Skeleton className="h-5 w-full" />
                          <Skeleton className="h-4 w-24" />
                          <div className="flex justify-between">
                            <Skeleton className="h-5 w-14" />
                            <Skeleton className="h-4 w-12" />
                          </div>
                        </Card>
                      ))
                    : list.map((c) => (
                        <Card
                          key={c.id}
                          draggable
                          onDragStart={() => setDragId(c.id)}
                          onDragEnd={() => setDragId(null)}
                          className={cn(
                            "cursor-grab p-3 hover-lift active:cursor-grabbing border border-border/60 hover:shadow-md transition-shadow",
                            dragId === c.id && "opacity-40",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-mono text-[10px] font-semibold text-muted-foreground">
                              {c.numero}
                            </span>
                            <GripVertical className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 cursor-grab" />
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-sm font-semibold tracking-tight">
                            {c.titulo}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {c.departamento?.nome || "Sem secretaria"}
                          </p>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <PriorityBadge value={c.prioridade} />
                            <span className="flex items-center gap-1 text-[11px] text-muted-foreground truncate max-w-[100px]">
                              <User className="h-3 w-3 flex-shrink-0" />
                              <span className="truncate">{c.tecnico?.nome ?? "Não atribuído"}</span>
                            </span>
                          </div>
                        </Card>
                      ))}

                  {!isLoading && list.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-muted-foreground flex-1 border border-dashed rounded-lg bg-card/10">
                      <p>Nenhum chamado</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
