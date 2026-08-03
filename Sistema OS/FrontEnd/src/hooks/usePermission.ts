import { useAuth } from "./useAuth";

type RoleSlug = "administrador" | "gestor" | "tecnico" | "usuario";

export function usePermission() {
  const { user } = useAuth();

  const role = user?.role?.slug as RoleSlug | undefined;
  const permissions = user?.permissions ?? [];

  const hasRole = (...roles: RoleSlug[]) => {
    if (!role) return false;
    return roles.includes(role);
  };

  const hasPermission = (...slugs: string[]) => {
    return slugs.every((s) => permissions.includes(s));
  };

  const isAdmin = () => role === "administrador";
  const isGestor = () => role === "gestor";
  const isTecnico = () => role === "tecnico";
  const isUsuario = () => role === "usuario";

  const canManageUsers = () => isAdmin() || hasPermission("users:manage");
  const canManageEquipamentos = () => isAdmin() || hasPermission("equipamentos:manage");
  const canViewRelatorios = () => isAdmin() || hasPermission("relatorios:read");
  const canViewDashboard = () => !isUsuario() && (isAdmin() || isGestor() || isTecnico() || hasPermission("dashboard:read"));
  const canAssignChamados = () => isAdmin() || hasPermission("chamados:assign");
  const canDeleteChamados = () => isAdmin() || hasPermission("chamados:delete");
  const canCloseChamados = () => isAdmin() || hasPermission("chamados:close");
  const canViewTecnicos = () => isAdmin() || isGestor() || isTecnico();

  const can = (action: string) => hasPermission(action) || isAdmin();

  return {
    role,
    permissions,
    hasRole,
    hasPermission,
    isAdmin,
    isGestor,
    isTecnico,
    isUsuario,
    canManageUsers,
    canManageEquipamentos,
    canViewRelatorios,
    canViewDashboard,
    canAssignChamados,
    canDeleteChamados,
    canCloseChamados,
    canViewTecnicos,
    can,
  };
}
