import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import type { ChamadosPorPeriodo } from "@/services/dashboard.service";

interface StatusChartProps {
  data: ChamadosPorPeriodo[];
}

export const StatusChart: React.FC<StatusChartProps> = ({ data }) => {
  // Format date for chart (e.g., from '2026-05-19' to '19/05')
  const formattedData = data.map((item) => {
    const [, month, day] = item.data.split("-");
    return {
      ...item,
      label: `${day}/${month}`,
      abertos: item.total - item.finalizados,
    };
  });

  return (
    <Card className="p-5 lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Evolução de Chamados</h3>
          <p className="text-xs text-muted-foreground">Volume diário no período</p>
        </div>
        <Badge variant="secondary" className="gap-1">
          <TrendingUp className="h-3 w-3 text-primary" />
          Acompanhamento
        </Badge>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="g-abertos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="g-finalizados" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-success)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--color-success)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="var(--color-muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="var(--color-muted-foreground)"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                background: "var(--color-popover)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
              }}
              labelStyle={{ color: "var(--color-foreground)", fontWeight: 600, marginBottom: 4 }}
            />
            <Legend iconType="circle" />
            <Area
              type="monotone"
              name="Novos (Abertos)"
              dataKey="abertos"
              stroke="var(--color-primary)"
              fill="url(#g-abertos)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              name="Concluídos"
              dataKey="finalizados"
              stroke="var(--color-success)"
              fill="url(#g-finalizados)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};
