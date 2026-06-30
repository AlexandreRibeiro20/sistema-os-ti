import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChamadoForm } from "./ChamadoForm";
import type { Chamado } from "@/types";
import { FileText, Pencil } from "lucide-react";

interface ChamadoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chamado?: Chamado | null;
  onSubmit: (data: any) => Promise<void>;
  isLoading: boolean;
}

export const ChamadoModal: React.FC<ChamadoModalProps> = ({
  open,
  onOpenChange,
  chamado,
  onSubmit,
  isLoading,
}) => {
  const isEditing = Boolean(chamado);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div
              className={`flex items-center justify-center w-9 h-9 rounded-lg ${
                isEditing ? "bg-primary/10 text-primary" : "bg-emerald-50 text-emerald-600"
              }`}
            >
              {isEditing ? <Pencil className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
            </div>
            <div>
              <DialogTitle>
                {isEditing ? `Editar OS #${chamado?.numero}` : "Nova ordem de serviço"}
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                {isEditing
                  ? "Atualize os campos necessários e salve as alterações."
                  : "Preencha os campos abaixo para registrar um novo chamado."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ChamadoForm
          mode={isEditing ? "edit" : "create"}
          defaultValues={chamado ?? undefined}
          onSubmit={onSubmit}
          isLoading={isLoading}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
};
