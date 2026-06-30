import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EquipamentoForm } from "./EquipamentoForm";
import type { Equipamento } from "@/services/equipamentos.service";
import { Monitor, PlusCircle } from "lucide-react";

interface EquipamentoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  equipamento?: Equipamento | null;
  onSubmit: (data: any) => Promise<void>;
  isLoading?: boolean;
}

export const EquipamentoModal: React.FC<EquipamentoModalProps> = ({
  open,
  onOpenChange,
  equipamento,
  onSubmit,
  isLoading,
}) => {
  const isEditing = !!equipamento;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden">
        <div className="bg-muted/30 p-6 pb-4 border-b">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10 text-primary">
                {isEditing ? <Monitor className="h-5 w-5" /> : <PlusCircle className="h-5 w-5" />}
              </div>
              <div>
                <DialogTitle className="text-xl">
                  {isEditing
                    ? `Editar Equipamento ${equipamento.patrimonio || "sem patrimonio"}`
                    : "Novo Equipamento"}
                </DialogTitle>
                <DialogDescription>
                  {isEditing
                    ? "Atualize as informações do ativo tecnológico."
                    : "Registre um novo equipamento no inventário da prefeitura."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        <div className="p-6">
          <EquipamentoForm
            defaultValues={equipamento || undefined}
            onSubmit={onSubmit}
            isLoading={isLoading}
            onCancel={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
