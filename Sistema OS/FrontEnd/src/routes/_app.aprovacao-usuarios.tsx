import { createFileRoute } from "@tanstack/react-router";
import { ProtectedRoute } from "./-ProtectedRoute";
import AprovacaoUsuarios from "../pages/AprovacaoUsuarios";

export const Route = createFileRoute("/_app/aprovacao-usuarios")({
  component: () => (
    <ProtectedRoute allowedRoles={["administrador"]}>
      <AprovacaoUsuarios />
    </ProtectedRoute>
  ),
});
