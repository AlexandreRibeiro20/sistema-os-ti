import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { equipamentosService, Equipamento } from "@/services/equipamentos.service";
import { EquipamentosTable, SortField } from "@/components/equipamentos/EquipamentosTable";
import { EquipamentoModal } from "@/components/equipamentos/EquipamentoModal";
import { EquipamentoDetailModal } from "@/components/equipamentos/EquipamentoDetailModal";
import { DeleteConfirmModal } from "@/components/equipamentos/DeleteConfirmModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Plus, Search, RefreshCw, Computer, Network, Printer, Monitor } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { toast } from "sonner";
import { usePermission } from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";

export const EquipamentosPage = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { canManageEquipamentos, isUsuario } = usePermission();
  const canEditEq = canManageEquipamentos();

  // States
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [tipo, setTipo] = useState<string>("todos");
  const [status, setStatus] = useState<string>("todos");
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedEq, setSelectedEq] = useState<Equipamento | null>(null);
  const [viewingEq, setViewingEq] = useState<Equipamento | null>(null);

  // Queries
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["equipamentos", page, limit, debouncedSearch, tipo, status, sortField, sortOrder],
    queryFn: () =>
      equipamentosService.getAll({
        page,
        limit,
        search: debouncedSearch || undefined,
        tipo: tipo !== "todos" ? tipo : undefined,
        status: status !== "todos" ? status : undefined,
        sortBy: sortField,
        sortOrder,
      }),
  });

  const { data: statsData } = useQuery({
    queryKey: ["equipamentos-stats"],
    queryFn: () => equipamentosService.getAll({ limit: 1000 }), // simplificação para pegar stats ou ideal seria um endpoint /resumo
  });

  // Derived stats
  const allEq = statsData?.data || [];
  const stats = {
    total: allEq.length,
    ativos: allEq.filter((e) => e.status === "ATIVO").length,
    manutencao: allEq.filter((e) => e.status === "EM_MANUTENCAO").length,
    inativos: allEq.filter((e) => e.status === "INATIVO" || e.status === "DESCARTADO").length,
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: equipamentosService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipamentos"] });
      queryClient.invalidateQueries({ queryKey: ["equipamentos-stats"] });
      setPage(1);
      setSearch("");
      setTipo("todos");
      setStatus("todos");
      setSortField("createdAt");
      setSortOrder("desc");
      toast.success("Equipamento cadastrado com sucesso!");
      setIsModalOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Erro ao cadastrar equipamento");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => equipamentosService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipamentos"] });
      queryClient.invalidateQueries({ queryKey: ["equipamentos-stats"] });
      toast.success("Equipamento atualizado com sucesso!");
      setIsModalOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Erro ao atualizar equipamento");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: equipamentosService.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipamentos"] });
      queryClient.invalidateQueries({ queryKey: ["equipamentos-stats"] });
      toast.success("Equipamento removido com sucesso!");
      setIsDeleteModalOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Erro ao remover equipamento");
    },
  });

  // Handlers
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleCreate = () => {
    setSelectedEq(null);
    setIsModalOpen(true);
  };

  const handleEdit = (eq: Equipamento) => {
    setSelectedEq(eq);
    setIsModalOpen(true);
  };

  const handleDelete = (eq: Equipamento) => {
    setSelectedEq(eq);
    setIsDeleteModalOpen(true);
  };

  const handleView = (eq: Equipamento) => {
    setViewingEq(eq);
  };

  const handleSubmit = async (formData: any) => {
    if (selectedEq) {
      await updateMutation.mutateAsync({ id: selectedEq.id, data: formData });
    } else {
      await createMutation.mutateAsync(formData);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">Equipamentos</h1>
          <p className="text-sm text-muted-foreground">
            {isUsuario()
              ? `Inventário patrimonial do setor: ${user?.departamento?.nome || "Sua secretaria"}`
              : "Gestão e inventário do parque tecnológico municipal"}
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            className="shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin text-primary" : ""}`} />
          </Button>
          {canEditEq && (
            <Button onClick={handleCreate} className="gradient-primary shadow-elegant">
              <Plus className="mr-2 h-4 w-4" /> Novo Equipamento
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 hover-lift">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Computer className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Inventário</p>
              <p className="text-xl font-bold">{stats.total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 hover-lift border-emerald-500/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
              <Monitor className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Ativos</p>
              <p className="text-xl font-bold">{stats.ativos}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 hover-lift border-amber-500/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
              <Network className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Em Manutenção</p>
              <p className="text-xl font-bold">{stats.manutencao}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 hover-lift">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Inativos/Baixados</p>
              <p className="text-xl font-bold">{stats.inativos}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por patrimônio, marca, modelo ou serial..."
            className="pl-9 bg-muted/40"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Select
            value={tipo}
            onValueChange={(v) => {
              setTipo(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[160px] bg-muted/40">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os tipos</SelectItem>
              <SelectItem value="COMPUTADOR">Computador</SelectItem>
              <SelectItem value="NOTEBOOK">Notebook</SelectItem>
              <SelectItem value="IMPRESSORA">Impressora</SelectItem>
              <SelectItem value="SWITCH">Switch</SelectItem>
              <SelectItem value="ROTEADOR">Roteador</SelectItem>
              <SelectItem value="NOBREAK">Nobreak</SelectItem>
              <SelectItem value="OUTRO">Outros</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-[160px] bg-muted/40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os status</SelectItem>
              <SelectItem value="ATIVO">Ativos</SelectItem>
              <SelectItem value="EM_MANUTENCAO">Em Manutenção</SelectItem>
              <SelectItem value="EMPRESTADO">Emprestados</SelectItem>
              <SelectItem value="INATIVO">Inativos</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <EquipamentosTable
        equipamentos={data?.data || []}
        isLoading={isLoading}
        sortConfig={{ field: sortField, order: sortOrder }}
        onSortChange={handleSort}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        canEdit={canEditEq}
        canDelete={canEditEq}
        page={data?.page || page}
        totalPages={data?.totalPages || 1}
        onPageChange={setPage}
      />

      <EquipamentoDetailModal
        open={Boolean(viewingEq)}
        onOpenChange={(open) => {
          if (!open) setViewingEq(null);
        }}
        equipamento={viewingEq}
      />

      <EquipamentoModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        equipamento={selectedEq}
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      <DeleteConfirmModal
        open={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        equipamento={selectedEq}
        onConfirm={async (id) => await deleteMutation.mutateAsync(id)}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};

export default EquipamentosPage;
