import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/pages/Dashboard";
import { ProtectedRoute } from "./-ProtectedRoute";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard · Sistema de OS" }],
  }),
  component: () => (
    <ProtectedRoute allowedRoles={["administrador", "gestor", "tecnico"]}>
      <DashboardPage />
    </ProtectedRoute>
  ),
});
