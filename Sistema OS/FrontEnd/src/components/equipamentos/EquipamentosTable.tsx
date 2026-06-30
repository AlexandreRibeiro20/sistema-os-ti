import React from "react";
import { Eye, Edit, Trash2, ArrowUpDown, ArrowUp, ArrowDown, PackageSearch } from "lucide-react";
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
import type { Equipamento } from "@/services/equipamentos.service";
import { StatusEquipamentoBadge, tipoEquipamentoConfig } from "./StatusEquipamentoBadge";

export type SortField = "patrimonio" | "marca" | "tipo" | "status" | "createdAt";
export type SortOrder = "asc" | "desc";

export interface SortConfig {
  field: SortField;
  order: SortOrder;
}

interface EquipamentosTableProps {
  equipamentos: Equipamento[];
  isLoading?: boolean;
  sortConfig?: SortConfig;
  onSortChange?: (field: SortField) => void;
  onView: (eq: Equipamento) => void;
  onEdit: (eq: Equipamento) => void;
  onDelete: (eq: Equipamento) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
}

function SkeletonRow() {
  return (
    <TableRow className="animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <TableCell key={i}>
          <div className="h-4 bg-muted rounded" style={{ width: `${60 + Math.random() * 30}%` }} />
        </TableCell>
      ))}
    </TableRow>
  );
}

function SortIcon({ field, config }: { field: SortField; config?: SortConfig }) {
  if (!config || config.field !== field) return <ArrowUpDown className="ml-1 h-3 w-3 opacity-40" />;
  return config.order === "asc" ? (
    <ArrowUp className="ml-1 h-3 w-3 text-primary" />
  ) : (
    <ArrowDown className="ml-1 h-3 w-3 text-primary" />
  );
}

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
        {label} <SortIcon field={field} config={config} />
      </button>
    </TableHead>
  );
}

export const EquipamentosTable: React.FC<EquipamentosTableProps> = ({
  equipamentos,
  isLoading,
  sortConfig,
  onSortChange,
  onView,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = false,
  page = 1,
  totalPages = 1,
  onPageChange,
}) => {
  return (
    <TooltipProvider delayDuration={300}>
      <div className="border rounded-lg overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <SortableHead
                field="patrimonio"
                label="Patrimônio"
                config={sortConfig}
                onSort={onSortChange}
                className="w-[120px]"
              />
              <SortableHead
                field="marca"
                label="Equipamento"
                config={sortConfig}
                onSort={onSortChange}
              />
              <SortableHead
                field="tipo"
                label="Tipo"
                config={sortConfig}
                onSort={onSortChange}
                className="hidden sm:table-cell"
              />
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden md:table-cell">
                Departamento
              </TableHead>
              <SortableHead
                field="status"
                label="Status"
                config={sortConfig}
                onSort={onSortChange}
              />
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : equipamentos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="flex items-center justify-center w-16 h-16 rounded-full bg-muted/50 mb-4">
                      <PackageSearch className="h-8 w-8 text-muted-foreground/60" />
                    </div>
                    <p className="text-base font-medium text-muted-foreground">
                      Nenhum equipamento encontrado
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              equipamentos.map((e, idx) => {
                const Icon = tipoEquipamentoConfig[e.tipo]?.icon || PackageSearch;

                return (
                  <TableRow
                    key={e.id}
                    className="group hover:bg-muted/20 transition-colors"
                    style={{
                      animationDelay: `${idx * 30}ms`,
                      animation: "fadeInUp 0.25s ease both",
                    }}
                  >
                    <TableCell>
                      <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded border">
                        {e.patrimonio || "-"}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded bg-primary/5 text-primary/70">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium text-sm truncate max-w-[200px]">
                            {e.marca} {e.modelo}
                          </p>
                          {e.serial && (
                            <p className="text-[11px] text-muted-foreground font-mono">
                              SN: {e.serial}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="hidden sm:table-cell text-sm">
                      {tipoEquipamentoConfig[e.tipo]?.label || e.tipo}
                    </TableCell>

                    <TableCell className="hidden md:table-cell text-sm">
                      {e.departamento?.nome || (
                        <span className="text-muted-foreground italic">Não alocado</span>
                      )}
                    </TableCell>

                    <TableCell>
                      <StatusEquipamentoBadge value={e.status} />
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => onView(e)}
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
                                onClick={() => onEdit(e)}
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
                                onClick={() => onDelete(e)}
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
                );
              })
            )}
          </TableBody>
        </Table>

        {totalPages > 1 && onPageChange && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/10">
            <div className="text-xs text-muted-foreground">
              Página <span className="font-medium">{page}</span> de{" "}
              <span className="font-medium">{totalPages}</span>
            </div>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
                className="h-8 text-xs"
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
                className="h-8 text-xs"
              >
                Próxima
              </Button>
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
};
