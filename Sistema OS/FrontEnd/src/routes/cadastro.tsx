import { createFileRoute } from "@tanstack/react-router";
import { Cadastro } from "../pages/Cadastro";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [{ title: "Auto Cadastro · Sistema de OS · Prefeitura" }],
  }),
  component: Cadastro,
});
