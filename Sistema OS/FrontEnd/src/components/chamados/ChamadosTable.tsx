import React from "react";
import { Eye, Edit, Trash2, ArrowUpDown, ArrowUp, ArrowDown, Inbox } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { Chamado } from "@/types";
import { formatDateTime } from "@/utils/format";
import { PriorityBadge, StatusBadge } from "./Badges";

// ─── Types ────────────────────────────────────────────────────────────────────

type SortField = "numero" | "titulo" | "prioridade" | "status" | "createdAt";
type SortOrder = "asc" | "desc";

export interface SortConfig {
  field: SortField;
  order: SortOrder;
}

interface ChamadosTableProps {
  chamados: Chamado[];
  isLoading?: boolean;
  sortConfig?: SortConfig;
  onSortChange?: (field: SortField) => void;
  onView: (chamado: Chamado) => void;
  onEdit: (chamado: Chamado) => void;
  onDelete: (chamado: Chamado) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <TableRow className="animate-pulse">
      {Array.from({ length: 7 }).map((_, i) => (
        <TableCell key={i}>
          <div className="h-4 bg-muted rounded" style={{ width: `${60 + Math.random() * 30}%` }} />
        </TableCell>
      ))}
    </TableRow>
  );
}

// ─── Sort icon ────────────────────────────────────────────────────────────────

function SortIcon({ field, config }: { field: SortField; config?: SortConfig }) {
  if (!config || config.field !== field) {
    return <ArrowUpDown className="ml-1 h-3 w-3 opacity-40" />;
  }
  return config.order === "asc" ? (
    <ArrowUp className="ml-1 h-3 w-3 text-primary" />
  ) : (
    <ArrowDown className="ml-1 h-3 w-3 text-primary" />
  );
}

// ─── Sortable header ──────────────────────────────────────────────────────────

function SortableHead({
  field,
  label,
  config,
  onSort,
  className,
}: {
  field: SortField;
  label: string;
  config?: SortConfig;
  onSort?: (f: SortField) => void;
  className?: string;
}) {
  return (
    <TableHead className={className}>
      <button
        onClick={() => onSort?.(field)}
        className="flex items-center text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors"
      >
        {label}
        <SortIcon field={field} config={config} />
      </button>
    </TableHead>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <TableRow>
      <TableCell colSpan={7}>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-muted/50 mb-4">
            <Inbox className="h-8 w-8 text-muted-foreground/60" />
          </div>
          <p className="text-base font-medium text-muted-foreground">Nenhum chamado encontrado</p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Tente ajustar os filtros ou abra um novo chamado.
          </p>
        </div>
      </TableCell>
    </TableRow>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const ChamadosTable: React.FC<ChamadosTableProps> = ({
  chamados,
  isLoading,
  sortConfig,
  onSortChange,
  onView,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = false,
}) => {
  return (
    <TooltipProvider delayDuration={300}>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <SortableHead
                field="numero"
                label="OS"
                config={sortConfig}
                onSort={onSortChange}
                className="w-[110px]"
              />
              <SortableHead
                field="titulo"
                label="Título"
                config={sortConfig}
                onSort={onSortChange}
              />
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Solicitante
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden lg:table-cell">
                Técnico
              </TableHead>
              <SortableHead
                field="prioridade"
                label="Prioridade"
                config={sortConfig}
                onSort={onSortChange}
                className="hidden sm:table-cell"
              />
              <SortableHead
                field="status"
                label="Status"
                config={sortConfig}
                onSort={onSortChange}
              />
              <SortableHead
                field="createdAt"
                label="Abertura"
                config={sortConfig}
                onSort={onSortChange}
                className="hidden md:table-cell"
              />
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
            ) : chamados.length === 0 ? (
              <EmptyState />
            ) : (
              chamados.map((c, idx) => (
                <TableRow
                  key={c.id}
                  className="group hover:bg-muted/20 transition-colors"
                  style={{
                    animationDelay: `${idx * 30}ms`,
                    animation: "fadeInUp 0.25s ease both",
                  }}
                >
                  {/* OS Number */}
                  <TableCell>
                    <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded text-muted-foreground">
                      #{c.numero}
                    </span>
                  </TableCell>

                  {/* Título */}
                  <TableCell className="max-w-[200px] lg:max-w-[280px]">
                    <p className="font-medium text-sm truncate" title={c.titulo}>
                      {c.titulo}
                    </p>
                    {c.departamento?.nome && (
                      <p className="text-xs text-muted-foreground truncate">
                        {c.departamento.nome}
                      </p>
                    )}
                  </TableCell>

                  {/* Solicitante */}
                  <TableCell>
                    <p className="text-sm">{c.solicitante?.nome ?? "—"}</p>
                  </TableCell>

                  {/* Técnico */}
                  <TableCell className="hidden lg:table-cell">
                    {c.tecnico ? (
                      <p className="text-sm">{c.tecnico.nome}</p>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">Não atribuído</span>
                    )}
                  </TableCell>

                  {/* Prioridade */}
                  <TableCell className="hidden sm:table-cell">
                    <PriorityBadge value={c.prioridade} />
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <StatusBadge value={c.status} />
                  </TableCell>

                  {/* Abertura */}
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateTime(c.createdAt)}
                  </TableCell>

                  {/* Ações */}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => onView(c)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Visualizar</TooltipContent>
                      </Tooltip>

                      {canEdit && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:text-primary"
                              onClick={() => onEdit(c)}
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Editar</TooltipContent>
                        </Tooltip>
                      )}

                      {canDelete && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 hover:text-destructive"
                              onClick={() => onDelete(c)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Excluir</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
};
