import { createFileRoute } from "@tanstack/react-router";
import { EquipamentosPage } from "@/pages/Equipamentos";

export const Route = createFileRoute("/_app/equipamentos")({
  head: () => ({
    meta: [{ title: "Equipamentos · Sistema de OS" }],
  }),
  component: EquipamentosPage,
});
