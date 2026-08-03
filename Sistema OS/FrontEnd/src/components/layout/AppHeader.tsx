import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Moon,
  Sun,
  ChevronRight,
  LogOut,
  User as UserIcon,
  Check,
  CheckCheck,
  Trash,
  Trash2,
  Loader2,
  Inbox,
} from "lucide-react";
import { useTheme } from "next-themes";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { timeAgo } from "@/utils/format";
import { useAuth } from "@/hooks/useAuth";
import { getBaseUrl } from "@/services/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsService } from "@/services/notifications.service";
import { toast } from "sonner";

const labels: Record<string, string> = {
  dashboard: "Dashboard",
  chamados: "Chamados",
  kanban: "Kanban",
  equipamentos: "Equipamentos",
  tecnicos: "Técnicos",
  relatorios: "Relatórios",
  configuracoes: "Configurações",
};

export function AppHeader() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const segments = path.split("/").filter(Boolean);

  const queryClient = useQueryClient();

  // Buscar notificações em tempo real
  const { data: notifData, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsService.getAll(1, 100),
    refetchInterval: 15000, // Atualiza a cada 15 segundos
    enabled: !!user,
  });

  const notifications = notifData?.notificacoes ?? [];
  const unreadCount = notifData?.naoLidas ?? 0;

  // Mutações para CRUD de notificações
  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationsService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: () => {
      toast.error("Erro ao marcar notificação como lida.");
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationsService.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Todas as notificações foram marcadas como lidas.");
    },
    onError: () => {
      toast.error("Erro ao marcar todas as notificações como lidas.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationsService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Notificação excluída.");
    },
    onError: () => {
      toast.error("Erro ao excluir notificação.");
    },
  });

  const deleteAllMutation = useMutation({
    mutationFn: () => notificationsService.deleteAll(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Todas as notificações foram limpas.");
    },
    onError: () => {
      toast.error("Erro ao limpar as notificações.");
    },
  });

  const handleNotificationClick = async (id: string, link?: string, lida?: boolean) => {
    if (!lida) {
      await markAsReadMutation.mutateAsync(id);
    }
    if (link) {
      if (link.startsWith("/chamados")) {
        const urlParams = new URLSearchParams(link.split("?")[1] || "");
        const chamadoId = urlParams.get("id");
        if (chamadoId) {
          navigate({ to: "/chamados", search: { id: chamadoId } as any });
          return;
        }
      }
      window.location.href = link;
    }
  };

  // Monta URL do avatar (suporta URL completa ou caminho relativo)
  const avatarUrl = user?.avatar
    ? user.avatar.startsWith("http")
      ? user.avatar
      : `${getBaseUrl()}/uploads/avatars/${user.avatar}`
    : "";

  // Iniciais do usuário logado
  const initials = user?.nome
    ? user.nome
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  const handleLogout = async () => {
    await logout();
    navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md">
      <SidebarTrigger className="shrink-0" />
      <nav className="hidden items-center gap-1 text-sm text-muted-foreground md:flex">
        <Link to="/dashboard" className="hover:text-foreground">
          Início
        </Link>
        {segments.map((s, i) => (
          <span key={i} className="flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground">{labels[s] ?? s}</span>
          </span>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Alternar tema"
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative hover:bg-muted/70 transition-colors"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <Badge
                  className="absolute -right-1 -top-1 h-[18px] min-w-[18px] rounded-full px-1 text-[9px] flex items-center justify-center font-bold animate-pulse"
                  variant="destructive"
                >
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-[360px] p-0 shadow-lg rounded-xl border bg-card/95 backdrop-blur-sm overflow-hidden transition-all duration-300"
          >
            <div className="flex items-center justify-between border-b p-4 bg-muted/20">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-foreground">Notificações</span>
                {unreadCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="text-[10px] py-0 px-1.5 font-medium bg-primary/10 text-primary hover:bg-primary/20"
                  >
                    {unreadCount} novas
                  </Badge>
                )}
              </div>
              {notifications.length > 0 && (
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-md"
                      onClick={() => markAllAsReadMutation.mutate()}
                      disabled={markAllAsReadMutation.isPending}
                      title="Marcar todas como lidas"
                    >
                      <CheckCheck className="h-3.5 w-3.5 mr-1" />
                      Lidas
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-md"
                    onClick={() => {
                      if (confirm("Deseja realmente limpar todas as notificações?")) {
                        deleteAllMutation.mutate();
                      }
                    }}
                    disabled={deleteAllMutation.isPending}
                    title="Excluir todas as notificações"
                  >
                    <Trash className="h-3.5 w-3.5 mr-1" />
                    Limpar
                  </Button>
                </div>
              )}
            </div>

            <div className="max-h-[340px] divide-y overflow-y-auto custom-scrollbar">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center p-8 text-muted-foreground gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Carregando notificações...</span>
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-10 text-muted-foreground gap-3 text-center">
                  <div className="p-3 bg-muted/30 rounded-full text-muted-foreground/60">
                    <Inbox className="h-8 w-8" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Sino vazio</p>
                    <p className="text-xs text-muted-foreground mt-1 max-w-[220px]">
                      Você não tem notificações registradas no momento.
                    </p>
                  </div>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`group relative flex items-start gap-3 p-4 text-sm transition-all duration-200 cursor-pointer border-l-2 ${
                      n.lida
                        ? "border-transparent hover:bg-muted/30"
                        : "border-primary bg-primary/5 hover:bg-primary/10"
                    }`}
                    onClick={() => handleNotificationClick(n.id, n.link || undefined, n.lida)}
                  >
                    <div className="flex-1 pr-10">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-foreground text-xs leading-none">
                          {n.titulo}
                        </span>
                        {!n.lida && (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-ping" />
                        )}
                      </div>
                      <p
                        className={`text-xs mt-1 leading-normal ${n.lida ? "text-muted-foreground" : "text-foreground font-medium"}`}
                      >
                        {n.mensagem}
                      </p>
                      <span className="text-[10px] text-muted-foreground mt-2 block font-light">
                        {timeAgo(n.createdAt)}
                      </span>
                    </div>

                    {/* Botões de Ação na Hover / Canto */}
                    <div className="absolute right-3 top-3.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      {!n.lida && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md"
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsReadMutation.mutate(n.id);
                          }}
                          disabled={markAsReadMutation.isPending}
                          title="Marcar como lida"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMutation.mutate(n.id);
                        }}
                        disabled={deleteMutation.isPending}
                        title="Excluir notificação"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2">
              <Avatar className="h-7 w-7">
                <AvatarImage src={avatarUrl} alt={user?.nome ?? "Usuário"} />
                <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium md:inline">
                {user?.nome ?? "Usuário"}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/configuracoes" className="flex items-center">
                <UserIcon className="mr-2 h-4 w-4" />
                Perfil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive cursor-pointer"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
