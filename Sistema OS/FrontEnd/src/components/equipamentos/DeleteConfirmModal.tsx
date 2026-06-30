import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Trash2, AlertTriangle } from "lucide-react";
import type { Equipamento } from "@/services/equipamentos.service";

interface DeleteConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  equipamento: Equipamento | null;
  onConfirm: (id: string) => Promise<void>;
  isLoading?: boolean;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  open,
  onOpenChange,
  equipamento,
  onConfirm,
  isLoading,
}) => {
  if (!equipamento) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-destructive/20">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="h-5 w-5" />
            </div>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-base">
            Tem certeza que deseja excluir o equipamento{" "}
            <strong className="text-foreground">
              {equipamento.marca} {equipamento.modelo}
            </strong>{" "}
            (Patrimônio: <span className="font-mono">{equipamento.patrimonio}</span>)?
          </AlertDialogDescription>
          <div className="mt-4 bg-amber-50 dark:bg-amber-950/50 p-3 rounded-md flex gap-2 text-amber-800 dark:text-amber-400 text-sm border border-amber-200 dark:border-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <p>
              Esta ação removerá o equipamento do inventário ativo. Históricos vinculados serão
              mantidos por segurança.
            </p>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4">
          <AlertDialogCancel disabled={isLoading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              onConfirm(equipamento.id);
            }}
            disabled={isLoading}
            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="mr-2 h-4 w-4" />
            )}
            Excluir Equipamento
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
