import React from "react";
import { Ticket, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import type { ResumoDashboard } from "@/services/dashboard.service";

interface MetricCardsProps {
  resumo: ResumoDashboard;
}

export const MetricCards: React.FC<MetricCardsProps> = ({ resumo }) => {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Chamados abertos"
        value={resumo.chamadosAbertos}
        delta={`${resumo.chamadosHoje} hoje`}
        icon={Ticket}
        tone="primary"
      />
      <StatCard
        title="Em andamento"
        value={resumo.chamadosEmAndamento}
        delta={`${resumo.chamadosSemTecnico} sem técnico`}
        icon={Clock}
        tone="warning"
      />
      <StatCard
        title="Urgentes"
        value={resumo.chamadosUrgentes}
        icon={AlertTriangle}
        tone="destructive"
      />
      <StatCard
        title="Concluídos"
        value={resumo.chamadosFinalizados}
        delta={`${resumo.taxaResolucao}% de resolução`}
        icon={CheckCircle2}
        tone="success"
      />
    </div>
  );
};
