import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ChamadosPorTecnico } from "@/services/dashboard.service";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface TecnicosChartProps {
  data: ChamadosPorTecnico[];
}

export const TecnicosChart: React.FC<TecnicosChartProps> = ({ data }) => {
  // Pegar os 5 técnicos com mais chamados ativos/total
  const topTecnicos = data.slice(0, 5);

  const tecnicosAtivos = data.filter((t) => t.total > 0).length;

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">Técnicos (Carga)</h3>
        <Badge variant="secondary" className="gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
          {tecnicosAtivos} com chamados
        </Badge>
      </div>

      {topTecnicos.length > 0 ? (
        <ul className="space-y-4 mt-6">
          {topTecnicos.map((t) => {
            const iniciais = t.tecnico.nome
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();

            return (
              <li
                key={t.tecnico.id}
                className="flex items-center gap-3 animate-fade-in group hover:bg-muted/30 p-2 rounded-md transition-colors -mx-2"
              >
                <Avatar className="h-10 w-10 border border-border shadow-sm">
                  <AvatarImage src={t.tecnico.avatar || undefined} alt={t.tecnico.nome} />
                  <AvatarFallback className="bg-primary/10 text-primary font-medium">
                    {iniciais}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium leading-none mb-1 group-hover:text-primary transition-colors">
                    {t.tecnico.nome}
                  </p>
                  <div className="flex gap-2 mt-1">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded-sm">
                      {t.emAndamento} andamento
                    </span>
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded-sm">
                      {t.finalizados} concluídos
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <Badge variant="outline" className="text-xs bg-background">
                    {t.total} total
                  </Badge>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
          Nenhum técnico com chamados atribuídos
        </div>
      )}
    </Card>
  );
};
