import React from "react";
import { Navigate, useLocation } from "@tanstack/react-router";
import { useAuth } from "../hooks/useAuth";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Slugs de roles permitidas (ex: ['administrador', 'gestor']) */
  allowedRoles?: string[];
}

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
            <a href="/dashboard">Ir ao Dashboard</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center text-blue-600">
          <Loader2 className="h-10 w-10 animate-spin mb-4" />
          <p className="text-slate-500 font-medium animate-pulse">Carregando sessão...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" search={{ redirect: location.pathname }} />;
  }

  if (allowedRoles && allowedRoles.length > 0 && user) {
    const userRoleSlug = user.role?.slug;
    if (!userRoleSlug || !allowedRoles.includes(userRoleSlug)) {
      return <ForbiddenPage />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
