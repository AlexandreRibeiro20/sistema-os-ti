import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { usersService, TecnicoResponse } from "../services/users.service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Mail,
  MessageSquare,
  Search,
  AlertCircle,
  RefreshCw,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { usePermission } from "../hooks/usePermission";

function ForbiddenPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <ShieldAlert className="mx-auto h-16 w-16 text-destructive mb-4" />
        <h1 className="text-6xl font-bold text-destructive">403</h1>
        <h2 className="mt-4 text-xl font-semibold">Acesso negado</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Você não tem permissão para acessar esta página. Entre em contato com o administrador do
          sistema.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link to="/dashboard">Ir ao Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/_app/tecnicos")({
  head: () => ({ meta: [{ title: "Técnicos · Sistema de OS" }] }),
  component: Tecnicos,
});

function Tecnicos() {
  const { canViewTecnicos } = usePermission();
  const hasPermission = canViewTecnicos();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [occupancyFilter, setOccupancyFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const itemsPerPage = 6;

  // Query do TanStack Query para carregar os técnicos
  const {
    data: rawTecnicos = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<TecnicoResponse[]>({
    queryKey: ["tecnicos"],
    queryFn: usersService.getTecnicos,
    retry: 2,
    refetchInterval: 30000, // Refetch automático a cada 30 segundos
    enabled: hasPermission,
  });

  // Filtros, busca, ordenação
  const filteredAndSortedTecnicos = useMemo(() => {
    let result = [...rawTecnicos];

    // Busca por nome, email ou cargo
    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.nome.toLowerCase().includes(term) ||
          t.email.toLowerCase().includes(term) ||
          (t.cargo && t.cargo.toLowerCase().includes(term)),
      );
    }

    // Filtro por Role
    if (roleFilter !== "all") {
      result = result.filter((t) => t.role?.slug === roleFilter);
    }

    // Filtro por Ocupação (chamados atribuídos ativos)
    if (occupancyFilter === "busy") {
      result = result.filter((t) => t._count.chamadosAtribuidos > 0);
    } else if (occupancyFilter === "free") {
      result = result.filter((t) => t._count.chamadosAtribuidos === 0);
    }

    // Ordenação
    result.sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return a.nome.localeCompare(b.nome);
        case "name-desc":
          return b.nome.localeCompare(a.nome);
        case "tickets-desc":
          return b._count.chamadosAtribuidos - a._count.chamadosAtribuidos;
        case "tickets-asc":
          return a._count.chamadosAtribuidos - b._count.chamadosAtribuidos;
        default:
          return 0;
      }
    });

    return result;
  }, [rawTecnicos, search, roleFilter, occupancyFilter, sortBy]);

  // Paginação
  const paginatedTecnicos = useMemo(() => {
    const startIndex = (page - 1) * itemsPerPage;
    return filteredAndSortedTecnicos.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedTecnicos, page]);

  const totalPages = Math.ceil(filteredAndSortedTecnicos.length / itemsPerPage) || 1;

  // Resetar página se os filtros mudarem
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleRoleChange = (val: string) => {
    setRoleFilter(val);
    setPage(1);
  };

  const handleOccupancyChange = (val: string) => {
    setOccupancyFilter(val);
    setPage(1);
  };

  const handleSortChange = (val: string) => {
    setSortBy(val);
    setPage(1);
  };

  // Funções de ação rápida (simulação/logs)
  const handleContactEmail = (email: string, nome: string) => {
    toast.success(`E-mail aberto para enviar para ${nome}: ${email}`);
    window.location.href = `mailto:${email}?subject=Ordem de Serviço`;
  };
  const handleContactMessage = (nome: string) => {
    toast.info(`Iniciando chat com ${nome} (módulo de chat em desenvolvimento)...`);
  };

  if (!hasPermission) {
    return <ForbiddenPage />;
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Técnicos</h1>
          <p className="text-sm text-muted-foreground">
            Equipe de TI, níveis de acesso e carga de chamados ativos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetch();
              toast.success("Lista de técnicos atualizada!");
            }}
            disabled={isFetching}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
          <div className="flex items-center rounded-lg border bg-muted/40 p-0.5">
            <Button
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode("table")}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Painel de Filtros e Busca */}
      <Card className="p-4">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, e-mail..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={roleFilter} onValueChange={handleRoleChange}>
            <SelectTrigger>
              <SelectValue placeholder="Nível de Acesso" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Níveis</SelectItem>
              <SelectItem value="administrador">Administradores</SelectItem>
              <SelectItem value="gestor">Gestores</SelectItem>
              <SelectItem value="tecnico">Técnicos</SelectItem>
            </SelectContent>
          </Select>

          <Select value={occupancyFilter} onValueChange={handleOccupancyChange}>
            <SelectTrigger>
              <SelectValue placeholder="Ocupação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as Cargas</SelectItem>
              <SelectItem value="free">Disponíveis (Sem chamados)</SelectItem>
              <SelectItem value="busy">Ocupados (Com chamados)</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={handleSortChange}>
            <SelectTrigger>
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name-asc">Nome (A-Z)</SelectItem>
              <SelectItem value="name-desc">Nome (Z-A)</SelectItem>
              <SelectItem value="tickets-desc">Mais Ocupados</SelectItem>
              <SelectItem value="tickets-asc">Mais Livres</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Renderização de Estados */}
      {isLoading ? (
        // Estado de Carregamento (Skeleton)
        viewMode === "table" ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[80px]"></TableHead>
                  <TableHead>Técnico</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Cargo / Nível</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Chamados Ativos</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <Skeleton className="h-10 w-10 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-32" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-16 rounded" />
                    </TableCell>
                    <TableCell className="text-center">
                      <Skeleton className="mx-auto h-5 w-8 rounded" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="ml-auto h-8 w-24 rounded" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
                <Skeleton className="h-8 w-full rounded" />
                <div className="flex gap-2">
                  <Skeleton className="h-9 flex-1 rounded" />
                  <Skeleton className="h-9 flex-1 rounded" />
                </div>
              </Card>
            ))}
          </div>
        )
      ) : isError ? (
        // Estado de Erro
        <Card className="flex flex-col items-center justify-center p-10 text-center border-destructive/20 bg-destructive/5">
          <AlertCircle className="h-10 w-10 text-destructive mb-3" />
          <h3 className="font-semibold text-lg text-destructive">Falha ao carregar técnicos</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            {error?.message || "Houve um problema ao se conectar com o servidor."}
          </p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            Tentar Novamente
          </Button>
        </Card>
      ) : filteredAndSortedTecnicos.length === 0 ? (
        // Estado Vazio
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <UserCheck className="h-12 w-12 text-muted-foreground mb-3" />
          <h3 className="font-semibold text-lg">Nenhum técnico encontrado</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Não há registros compatíveis com os filtros selecionados no momento.
          </p>
          {(search || roleFilter !== "all" || occupancyFilter !== "all") && (
            <Button
              variant="link"
              className="mt-2"
              onClick={() => {
                setSearch("");
                setRoleFilter("all");
                setOccupancyFilter("all");
              }}
            >
              Limpar Filtros
            </Button>
          )}
        </Card>
      ) : viewMode === "table" ? (
        // Tabela de Técnicos
        <div className="rounded-xl border bg-card text-card-foreground overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-[60px]"></TableHead>
                  <TableHead>Técnico</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Cargo / Nível</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Chamados Ativos</TableHead>
                  <TableHead className="text-right pr-6">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedTecnicos.map((t) => (
                  <TableRow key={t.id} className="hover:bg-muted/10 transition-colors">
                    <TableCell className="pl-6">
                      <Avatar>
                        <AvatarImage src={t.avatar || ""} alt={t.nome} />
                        <AvatarFallback className="gradient-primary text-primary-foreground font-semibold">
                          {t.nome
                            .split(" ")
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-semibold">{t.nome}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{t.email}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm">{t.cargo || "Técnico"}</span>
                        <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-semibold">
                          {t.role?.name || "Técnico"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className="bg-success/10 text-success border-success/20 hover:bg-success/20"
                      >
                        Ativo
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={t._count.chamadosAtribuidos > 0 ? "default" : "outline"}
                        className={
                          t._count.chamadosAtribuidos > 3
                            ? "bg-destructive text-destructive-foreground hover:bg-destructive"
                            : t._count.chamadosAtribuidos > 0
                              ? "bg-primary text-primary-foreground"
                              : ""
                        }
                      >
                        {t._count.chamadosAtribuidos}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          onClick={() => handleContactEmail(t.email, t.nome)}
                          title="Enviar E-mail"
                        >
                          <Mail className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          onClick={() => handleContactMessage(t.nome)}
                          title="Enviar Mensagem"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        // Grid de Cards (Layout Antigo Modernizado)
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedTecnicos.map((t) => (
            <Card key={t.id} className="hover-lift p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Avatar className="h-12 w-12 border-2 border-border">
                    <AvatarImage src={t.avatar || ""} alt={t.nome} />
                    <AvatarFallback className="gradient-primary text-primary-foreground font-semibold text-sm">
                      {t.nome
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm line-clamp-1">{t.nome}</p>
                    <p className="text-xs text-muted-foreground">{t.cargo || "Técnico"}</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-semibold mt-0.5">
                      {t.role?.name}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="bg-success/10 text-success border-success/20">
                  Ativo
                </Badge>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Chamados ativos</span>
                <span className="font-semibold">{t._count.chamadosAtribuidos}</span>
              </div>

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleContactEmail(t.email, t.nome)}
                >
                  <Mail className="mr-1.5 h-3.5 w-3.5" /> Email
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleContactMessage(t.nome)}
                >
                  <MessageSquare className="mr-1.5 h-3.5 w-3.5" /> Mensagem
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Controles de Paginação */}
      {!isLoading && !isError && filteredAndSortedTecnicos.length > 0 && (
        <div className="flex items-center justify-between border-t pt-4">
          <p className="text-xs text-muted-foreground">
            Exibindo de {Math.min(filteredAndSortedTecnicos.length, (page - 1) * itemsPerPage + 1)}{" "}
            a {Math.min(filteredAndSortedTecnicos.length, page * itemsPerPage)} de{" "}
            {filteredAndSortedTecnicos.length} técnicos
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-sm font-medium px-2">
              Página {page} de {totalPages}
            </div>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
