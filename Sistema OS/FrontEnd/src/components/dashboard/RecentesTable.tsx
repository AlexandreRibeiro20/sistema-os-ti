import React from "react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Ticket } from "lucide-react";
import type { Chamado } from "@/types";
import { PriorityBadge, StatusBadge } from "../chamados/Badges";
import { timeAgo } from "@/utils/format";

interface RecentesTableProps {
  chamados: Chamado[];
}

export const RecentesTable: React.FC<RecentesTableProps> = ({ chamados }) => {
  return (
    <Card className="p-5 lg:col-span-2">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10">
          <Ticket className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold">Chamados Recentes</h3>
          <p className="text-xs text-muted-foreground">Últimas 5 ordens de serviço registradas</p>
        </div>
      </div>

      <div className="border rounded-md overflow-hidden mt-4">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead className="w-[100px]">OS</TableHead>
              <TableHead>Título / Solicitante</TableHead>
              <TableHead className="hidden sm:table-cell">Prioridade</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Tempo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {chamados.length > 0 ? (
              chamados.map((c, idx) => (
                <TableRow
                  key={c.id}
                  className="hover:bg-muted/20 transition-colors"
                  style={{
                    animationDelay: `${idx * 50}ms`,
                    animation: "fadeInUp 0.25s ease both",
                  }}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    #{c.numero}
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <p className="font-medium text-sm truncate" title={c.titulo}>
                      {c.titulo}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {c.solicitante?.nome || "—"}
                    </p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <PriorityBadge value={c.prioridade} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge value={c.status} />
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">
                    {timeAgo(c.createdAt)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  Nenhum chamado recente.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
