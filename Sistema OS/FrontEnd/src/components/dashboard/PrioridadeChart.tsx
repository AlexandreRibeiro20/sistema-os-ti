import React from "react";
import { Card } from "@/components/ui/card";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { ChamadosPorPrioridade } from "@/services/dashboard.service";

interface PrioridadeChartProps {
  data: ChamadosPorPrioridade[];
}

const PRIORIDADE_COLORS: Record<string, string> = {
  BAIXA: "var(--color-info)",
  MEDIA: "var(--color-warning)",
  ALTA: "var(--color-primary)",
  URGENTE: "var(--color-destructive)",
};

const PRIORIDADE_LABELS: Record<string, string> = {
  BAIXA: "Baixa",
  MEDIA: "Média",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

export const PrioridadeChart: React.FC<PrioridadeChartProps> = ({ data }) => {
  const chartData = data.map((d) => ({
    name: PRIORIDADE_LABELS[d.prioridade] || d.prioridade,
    value: d.total,
    color: PRIORIDADE_COLORS[d.prioridade] || "var(--color-muted)",
  }));

  return (
    <Card className="p-5">
      <h3 className="font-semibold">Por prioridade</h3>
      <p className="mb-4 text-xs text-muted-foreground">Distribuição atual no banco de dados</p>
      <div className="h-72">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={4}
                animationDuration={800}
                animationEasing="ease-out"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "var(--color-popover)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 8,
                  color: "var(--color-foreground)",
                }}
                itemStyle={{ color: "var(--color-foreground)" }}
              />
              <Legend iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
            Nenhum dado disponível
          </div>
        )}
      </div>
    </Card>
  );
};
