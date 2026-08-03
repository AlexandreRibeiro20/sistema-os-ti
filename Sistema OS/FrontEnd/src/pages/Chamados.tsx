import React, { useState, useCallback, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  SlidersHorizontal,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";
import { usePermission } from "../hooks/usePermission";
import { getBaseUrl } from "../services/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  chamadosService,
  type CreateChamadoDto,
  type UpdateChamadoDto,
  type FilterChamadosDto,
} from "../services/chamados.service";
import { ChamadosTable, type SortConfig } from "../components/chamados/ChamadosTable";
import { ChamadoModal } from "../components/chamados/ChamadoModal";
import { ChamadoDetailModal } from "../components/chamados/ChamadoDetailModal";
import { DeleteConfirmModal } from "../components/chamados/DeleteConfirmModal";
import type { Chamado } from "../types";

// ─── Debounce hook ────────────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const PAGE_SIZE_OPTIONS = [10, 15, 25, 50];

// ─── Component ────────────────────────────────────────────────────────────────

export const ChamadosPage = () => {
  const queryClient = useQueryClient();
  const { can } = usePermission();
  const canEditChamados = can("chamados:update");
  const canDeleteChamados = can("chamados:delete");

  // ── Filtros ──────────────────────────────────────────────────────────────
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [prioridadeFilter, setPrioridadeFilter] = useState("");
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: "createdAt",
    order: "desc",
  });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  // ── Modals ────────────────────────────────────────────────────────────────
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingChamado, setEditingChamado] = useState<Chamado | null>(null);
  const [deletingChamado, setDeletingChamado] = useState<Chamado | null>(null);
  const [viewingChamado, setViewingChamado] = useState<Chamado | null>(null);

  // Abrir detalhes do chamado automaticamente se houver id na URL (vindo de uma notificação)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const chamadoId = params.get("id") || params.get("chamadoId");
    if (chamadoId) {
      // Limpa os parâmetros da URL para evitar reaberturas acidentais ao recarregar
      const newUrl = window.location.pathname;
      window.history.replaceState({}, "", newUrl);

      // Buscar detalhes do chamado e abrir o modal
      chamadosService
        .getById(chamadoId)
        .then((data) => {
          setViewingChamado(data);
        })
        .catch((err) => {
          console.error("Erro ao carregar chamado pela URL de notificação:", err);
          toast.error("Não foi possível carregar os detalhes do chamado.");
        });
    }
  }, []);

  // Debounce da busca para não disparar request a cada tecla
  const debouncedSearch = useDebounce(searchInput, 400);

  // Reseta para página 1 quando filtros mudam
  const prevFiltersRef = useRef({ debouncedSearch, statusFilter, prioridadeFilter });
  useEffect(() => {
    const prev = prevFiltersRef.current;
    if (
      prev.debouncedSearch !== debouncedSearch ||
      prev.statusFilter !== statusFilter ||
      prev.prioridadeFilter !== prioridadeFilter
    ) {
      setPage(1);
      prevFiltersRef.current = { debouncedSearch, statusFilter, prioridadeFilter };
    }
  }, [debouncedSearch, statusFilter, prioridadeFilter]);

  // ── Query params ──────────────────────────────────────────────────────────
  const filters: FilterChamadosDto = {
    page,
    limit,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter && statusFilter !== "_all" && { status: statusFilter }),
    ...(prioridadeFilter && prioridadeFilter !== "_all" && { prioridade: prioridadeFilter }),
    sortBy: sortConfig.field,
    sortOrder: sortConfig.order,
  };

  // ── GET: Buscar chamados paginados ────────────────────────────────────────
  const {
    data: paginated,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["chamados", filters],
    queryFn: () => chamadosService.getAll(filters),
    placeholderData: (prev) => prev, // mantém dados antigos enquanto refetch
    staleTime: 30_000,
  });

  const chamados = paginated?.data ?? [];
  const totalPages = paginated?.totalPages ?? 1;
  const total = paginated?.total ?? 0;

  // ── POST: Criar chamado ───────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (data: CreateChamadoDto) => chamadosService.create(data),
    onSuccess: (chamado) => {
      queryClient.invalidateQueries({ queryKey: ["chamados"] });
      toast.success(`Chamado #${chamado.numero} aberto com sucesso!`, {
        description: chamado.titulo,
      });
      setIsFormModalOpen(false);
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message ?? error.message ?? "Erro ao criar chamado";
      toast.error("Falha ao criar chamado", { description: msg });
    },
  });

  // ── PATCH: Atualizar chamado ──────────────────────────────────────────────
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateChamadoDto }) =>
      chamadosService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chamados"] });
      toast.success("Chamado atualizado com sucesso!");
      setIsFormModalOpen(false);
      setEditingChamado(null);
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message ?? error.message ?? "Erro ao atualizar";
      toast.error("Falha ao atualizar chamado", { description: msg });
    },
  });

  // ── DELETE: Excluir chamado ───────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: (id: string) => chamadosService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chamados"] });
      toast.success("Chamado excluído com sucesso!");
      setDeletingChamado(null);
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message ?? error.message ?? "Erro ao excluir";
      toast.error("Falha ao excluir chamado", { description: msg });
    },
  });

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleFormSubmit = async (data: any) => {
    // Remove IDs UUID vazios (validação NestJS)
    const payload = { ...data };
    if (!payload.equipamentoId) delete payload.equipamentoId;
    if (!payload.departamentoId) delete payload.departamentoId;
    if (!payload.dataPrazo) delete payload.dataPrazo;
    if (payload.solucao === "") delete payload.solucao;

    if (editingChamado) {
      await updateMutation.mutateAsync({ id: editingChamado.id, data: payload });
    } else {
      await createMutation.mutateAsync(payload as CreateChamadoDto);
    }
  };

  const handleEdit = useCallback((chamado: Chamado) => {
    setEditingChamado(chamado);
    setIsFormModalOpen(true);
  }, []);

  const handleDelete = useCallback((chamado: Chamado) => {
    setDeletingChamado(chamado);
  }, []);

  const handleView = useCallback((chamado: Chamado) => {
    setViewingChamado(chamado);
  }, []);

  const handleSortChange = useCallback((field: SortConfig["field"]) => {
    setSortConfig((prev) => ({
      field,
      order: prev.field === field && prev.order === "asc" ? "desc" : "asc",
    }));
    setPage(1);
  }, []);

  const handleOpenCreate = () => {
    setEditingChamado(null);
    setIsFormModalOpen(true);
  };

  const clearFilters = () => {
    setSearchInput("");
    setStatusFilter("");
    setPrioridadeFilter("");
    setPage(1);
  };

  const hasActiveFilters =
    debouncedSearch ||
    (statusFilter && statusFilter !== "_all") ||
    (prioridadeFilter && prioridadeFilter !== "_all");

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestão de Chamados</h1>
          <p className="text-sm text-muted-foreground">
            Abra, acompanhe e gerencie as ordens de serviço de TI
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Atualizar lista"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
          <Button
            onClick={handleOpenCreate}
            className="gradient-primary text-primary-foreground shadow-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo Chamado
          </Button>
        </div>
      </div>

      {/* Card principal */}
      <Card className="p-5 border-slate-200 shadow-sm">
        {/* Barra de filtros */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          {/* Busca */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por OS, título ou descrição..."
              className="pl-9 pr-8"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filtro Status */}
          <Select value={statusFilter || "_all"} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SlidersHorizontal className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Todos os status</SelectItem>
              <SelectItem value="ABERTO">Aberto</SelectItem>
              <SelectItem value="EM_ANDAMENTO">Em andamento</SelectItem>
              <SelectItem value="AGUARDANDO_PECA">Aguard. Peça</SelectItem>
              <SelectItem value="AGUARDANDO_USUARIO">Aguard. Usuário</SelectItem>
              <SelectItem value="FINALIZADO">Finalizado</SelectItem>
              <SelectItem value="CANCELADO">Cancelado</SelectItem>
            </SelectContent>
          </Select>

          {/* Filtro Prioridade */}
          <Select value={prioridadeFilter || "_all"} onValueChange={setPrioridadeFilter}>
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="Prioridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="_all">Todas</SelectItem>
              <SelectItem value="BAIXA">Baixa</SelectItem>
              <SelectItem value="MEDIA">Média</SelectItem>
              <SelectItem value="ALTA">Alta</SelectItem>
              <SelectItem value="URGENTE">Urgente</SelectItem>
            </SelectContent>
          </Select>

          {/* Botão limpar filtros */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Limpar
            </Button>
          )}
        </div>

        {/* Info linha + filtros ativos */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {!isLoading && (
              <span>
                {total === 0
                  ? "Nenhum chamado"
                  : `${total} chamado${total !== 1 ? "s" : ""} encontrado${total !== 1 ? "s" : ""}`}
              </span>
            )}
            {isFetching && !isLoading && (
              <span className="text-xs text-primary animate-pulse">● atualizando</span>
            )}
          </div>
          {hasActiveFilters && (
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">Filtros:</span>
              {debouncedSearch && (
                <Badge variant="secondary" className="text-xs h-5">
                  &ldquo;{debouncedSearch}&rdquo;
                </Badge>
              )}
              {statusFilter && statusFilter !== "_all" && (
                <Badge variant="secondary" className="text-xs h-5">
                  {statusFilter}
                </Badge>
              )}
              {prioridadeFilter && prioridadeFilter !== "_all" && (
                <Badge variant="secondary" className="text-xs h-5">
                  {prioridadeFilter}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Tabela */}
        {isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center border border-destructive/20 rounded-lg bg-destructive/5">
            <p className="text-destructive font-medium mb-2">⚠ Erro ao carregar chamados</p>
            <p className="text-sm text-muted-foreground mb-4">
              Verifique se o backend está rodando em{" "}
              <code className="text-xs bg-muted px-1 rounded">
                {getBaseUrl() || "http://localhost:3000"}
              </code>
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-2 h-3.5 w-3.5" />
              Tentar novamente
            </Button>
          </div>
        ) : (
          <ChamadosTable
            chamados={chamados}
            isLoading={isLoading}
            sortConfig={sortConfig}
            onSortChange={handleSortChange}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
            canEdit={canEditChamados}
            canDelete={canDeleteChamados}
          />
        )}

        {/* Paginação */}
        {!isLoading && !isError && total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 pt-4 border-t">
            {/* Items por página */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Mostrar</span>
              <Select
                value={String(limit)}
                onValueChange={(v) => {
                  setLimit(Number(v));
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-[70px] text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span>por página</span>
            </div>

            {/* Controles de página */}
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage(1)}
                disabled={page <= 1}
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>

              <span className="text-sm px-3 min-w-[120px] text-center">
                Página <strong>{page}</strong> de <strong>{totalPages}</strong>
              </span>

              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage(totalPages)}
                disabled={page >= totalPages}
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal Ver Detalhes + Anexos */}
      <ChamadoDetailModal
        open={Boolean(viewingChamado)}
        onOpenChange={(open) => {
          if (!open) setViewingChamado(null);
        }}
        chamado={viewingChamado}
      />

      {/* Modal Criar / Editar */}
      <ChamadoModal
        open={isFormModalOpen}
        onOpenChange={(open) => {
          setIsFormModalOpen(open);
          if (!open) setEditingChamado(null);
        }}
        chamado={editingChamado}
        onSubmit={handleFormSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Modal Confirmar Exclusão */}
      <DeleteConfirmModal
        open={Boolean(deletingChamado)}
        onOpenChange={(open) => {
          if (!open) setDeletingChamado(null);
        }}
        chamado={deletingChamado}
        onConfirm={() => {
          if (deletingChamado) deleteMutation.mutate(deletingChamado.id);
        }}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};

export default ChamadosPage;
