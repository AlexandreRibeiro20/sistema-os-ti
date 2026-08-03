import React, { useState, useEffect } from "react";
import { usersService } from "../services/users.service";
import { User } from "../services/auth.service";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Ban,
  Unlock,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type FilterType = "PENDENTE_APROVACAO" | "ATIVO" | "BLOQUEADO" | "INATIVO" | "TODOS";
type ActionType = "aprovar" | "rejeitar" | "bloquear" | "desbloquear" | null;

interface ActionState {
  type: ActionType;
  user: User | null;
  motivo: string;
  loading: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  PENDENTE_APROVACAO: "Pendente",
  ATIVO: "Aprovado",
  BLOQUEADO: "Bloqueado",
  INATIVO: "Inativo/Rejeitado",
};

const FILTER_LABELS: Record<FilterType, string> = {
  PENDENTE_APROVACAO: "Pendentes",
  ATIVO: "Aprovados",
  BLOQUEADO: "Bloqueados",
  INATIVO: "Inativos",
  TODOS: "Todos",
};

function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return <Badge variant="secondary">–</Badge>;
  const map: Record<string, string> = {
    PENDENTE_APROVACAO: "bg-amber-50 text-amber-700 border-amber-200",
    ATIVO: "bg-green-50 text-green-700 border-green-200",
    BLOQUEADO: "bg-red-50 text-red-700 border-red-200",
    INATIVO: "bg-slate-100 text-slate-500 border-slate-200",
  };
  return (
    <Badge variant="outline" className={map[status] || ""}>
      {STATUS_LABELS[status] || status}
    </Badge>
  );
}

export const AprovacaoUsuarios = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("PENDENTE_APROVACAO");
  const [action, setAction] = useState<ActionState>({
    type: null,
    user: null,
    motivo: "",
    loading: false,
  });

  const loadUsers = async () => {
    setLoading(true);
    try {
      if (filter === "PENDENTE_APROVACAO") {
        const data = await usersService.getPendentes();
        setUsers(data);
      } else {
        const response = await usersService.getAllUsers({ limit: 200 });
        const allUsers = response.data;
        setUsers(
          filter === "TODOS"
            ? allUsers
            : allUsers.filter((u: any) => u.status === filter)
        );
      }
    } catch {
      toast.error("Erro ao carregar usuários.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUsers(); }, [filter]);

  const openAction = (type: ActionType, user: User) =>
    setAction({ type, user, motivo: "", loading: false });

  const closeAction = () =>
    setAction({ type: null, user: null, motivo: "", loading: false });

  const needsMotivo = action.type === "rejeitar" || action.type === "bloquear";

  const confirmAction = async () => {
    if (!action.type || !action.user) return;
    if (needsMotivo && !action.motivo.trim()) {
      toast.error("Informe o motivo antes de confirmar.");
      return;
    }
    setAction((s) => ({ ...s, loading: true }));
    try {
      const { type, user, motivo } = action;
      if (type === "aprovar") await usersService.aprovar(user.id);
      else if (type === "rejeitar") await usersService.rejeitar(user.id, motivo);
      else if (type === "bloquear") await usersService.bloquear(user.id, motivo);
      else if (type === "desbloquear") await usersService.desbloquear(user.id);

      const labels: Record<string, string> = {
        aprovar: "aprovado",
        rejeitar: "rejeitado",
        bloquear: "bloqueado",
        desbloquear: "desbloqueado",
      };
      toast.success(`Usuário ${user.nome} ${labels[type]} com sucesso!`);
      closeAction();
      loadUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao executar ação.");
      setAction((s) => ({ ...s, loading: false }));
    }
  };

  const formatCpf = (cpf?: string | null) => {
    if (!cpf) return "–";
    const d = cpf.replace(/\D/g, "");
    return d.length === 11
      ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
      : cpf;
  };

  const actionLabels: Record<string, string> = {
    aprovar: "Aprovar cadastro",
    rejeitar: "Rejeitar cadastro",
    bloquear: "Bloquear usuário",
    desbloquear: "Desbloquear usuário",
  };

  const actionDescriptions: Record<string, string> = {
    aprovar: `Você está prestes a aprovar o cadastro de ${action.user?.nome}. Isso concederá acesso ao sistema.`,
    rejeitar: `Informe o motivo da rejeição do cadastro de ${action.user?.nome}.`,
    bloquear: `Informe o motivo do bloqueio de ${action.user?.nome}. O usuário não poderá fazer login.`,
    desbloquear: `Você está prestes a desbloquear ${action.user?.nome}. O usuário voltará a ter acesso.`,
  };

  const actionVariants: Record<string, "default" | "destructive"> = {
    aprovar: "default",
    rejeitar: "destructive",
    bloquear: "destructive",
    desbloquear: "default",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Aprovação de Usuários</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Gerencie o cadastro e acesso dos servidores ao sistema.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadUsers} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(FILTER_LABELS) as FilterType[]).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
          >
            {FILTER_LABELS[f]}
          </Button>
        ))}
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Nome</TableHead>
              <TableHead className="hidden md:table-cell">CPF</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead className="hidden lg:table-cell">Departamento</TableHead>
              <TableHead className="hidden lg:table-cell">Cadastro</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center h-32">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center h-40">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Users className="h-10 w-10 opacity-30" />
                    <p className="font-medium">Nenhum usuário encontrado</p>
                    <p className="text-sm">
                      {filter === "PENDENTE_APROVACAO"
                        ? "Não há cadastros aguardando aprovação no momento."
                        : `Nenhum usuário com status "${FILTER_LABELS[filter]}".`}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              users.map((user: any) => (
                <TableRow key={user.id} className="hover:bg-slate-50/50">
                  <TableCell className="font-medium">{user.nome}</TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {formatCpf(user.cpf)}
                  </TableCell>
                  <TableCell className="text-sm">{user.email}</TableCell>
                  <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                    {user.departamento?.nome || "–"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                    {user.createdAt
                      ? format(new Date(user.createdAt), "dd/MM/yyyy", { locale: ptBR })
                      : "–"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={user.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 flex-wrap">
                      {user.status === "PENDENTE_APROVACAO" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-700 hover:bg-green-50 border-green-200"
                            onClick={() => openAction("aprovar", user)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Aprovar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-700 hover:bg-red-50 border-red-200"
                            onClick={() => openAction("rejeitar", user)}
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" /> Rejeitar
                          </Button>
                        </>
                      )}
                      {user.status === "ATIVO" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-amber-700 hover:bg-amber-50 border-amber-200"
                          onClick={() => openAction("bloquear", user)}
                        >
                          <Ban className="h-3.5 w-3.5 mr-1" /> Bloquear
                        </Button>
                      )}
                      {user.status === "BLOQUEADO" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-blue-700 hover:bg-blue-50 border-blue-200"
                          onClick={() => openAction("desbloquear", user)}
                        >
                          <Unlock className="h-3.5 w-3.5 mr-1" /> Desbloquear
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {!loading && users.length > 0 && (
          <div className="px-4 py-2 border-t text-xs text-muted-foreground">
            {users.length} usuário{users.length !== 1 ? "s" : ""} encontrado{users.length !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Modal de Confirmação */}
      <Dialog open={!!action.type} onOpenChange={(open) => !open && closeAction()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              {action.type ? actionLabels[action.type] : ""}
            </DialogTitle>
            <DialogDescription>
              {action.type ? actionDescriptions[action.type] : ""}
            </DialogDescription>
          </DialogHeader>

          {needsMotivo && (
            <div className="space-y-2">
              <Label htmlFor="motivo">
                Motivo <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="motivo"
                placeholder="Descreva o motivo..."
                value={action.motivo}
                onChange={(e) => setAction((s) => ({ ...s, motivo: e.target.value }))}
                rows={3}
                className="resize-none"
              />
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={closeAction} disabled={action.loading}>
              Cancelar
            </Button>
            <Button
              variant={action.type ? actionVariants[action.type] : "default"}
              onClick={confirmAction}
              disabled={action.loading || (needsMotivo && !action.motivo.trim())}
            >
              {action.loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AprovacaoUsuarios;
