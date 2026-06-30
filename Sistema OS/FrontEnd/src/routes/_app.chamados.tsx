import { createFileRoute } from "@tanstack/react-router";
import { ChamadosPage } from "@/pages/Chamados";

export const Route = createFileRoute("/_app/chamados")({
  head: () => ({ meta: [{ title: "Chamados · Sistema de OS" }] }),
  component: ChamadosPage,
});
