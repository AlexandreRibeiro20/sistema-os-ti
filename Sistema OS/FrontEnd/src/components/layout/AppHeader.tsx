import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Moon, Sun, ChevronRight, LogOut, User as UserIcon } from "lucide-react";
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
import { atividades } from "@/mock/data";
import { timeAgo } from "@/utils/format";
import { useAuth } from "@/hooks/useAuth";
import { getBaseUrl } from "@/services/api";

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
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-4 w-4" />
              <Badge
                className="absolute -right-1 -top-1 h-4 min-w-4 rounded-full px-1 text-[10px]"
                variant="destructive"
              >
                {atividades.slice(0, 5).length}
              </Badge>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b p-3 text-sm font-semibold">Notificações</div>
            <div className="max-h-80 divide-y overflow-auto">
              {atividades.slice(0, 5).map((a) => (
                <div key={a.id} className="p-3 text-sm hover:bg-muted/50">
                  <p className="font-medium">{a.mensagem}</p>
                  <p className="text-xs text-muted-foreground">{timeAgo(a.data)}</p>
                </div>
              ))}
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
