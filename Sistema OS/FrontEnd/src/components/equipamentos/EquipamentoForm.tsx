import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Save } from "lucide-react";
import type { Equipamento } from "@/services/equipamentos.service";
import { tipoEquipamentoConfig } from "./StatusEquipamentoBadge";

const equipamentoSchema = z.object({
  patrimonio: z.string().optional(),
  serial: z.string().optional(),
  tipo: z.enum([
    "COMPUTADOR",
    "NOTEBOOK",
    "IMPRESSORA",
    "SWITCH",
    "ROTEADOR",
    "NOBREAK",
    "MONITOR",
    "TECLADO",
    "MOUSE",
    "SERVIDOR",
    "TELEFONE",
    "PROJETOR",
    "OUTRO",
  ]),
  marca: z.string().min(2, "Marca obrigatoria"),
  modelo: z.string().min(2, "Modelo obrigatorio"),
  especificacoes: z.string().optional(),
  status: z.enum(["ATIVO", "INATIVO", "EM_MANUTENCAO", "DESCARTADO", "EMPRESTADO"]).optional(),
  observacoes: z.string().optional(),
});

interface EquipamentoFormProps {
  defaultValues?: Partial<Equipamento>;
  onSubmit: (data: any) => Promise<void>;
  isLoading?: boolean;
  onCancel?: () => void;
}

export const EquipamentoForm: React.FC<EquipamentoFormProps> = ({
  defaultValues,
  onSubmit,
  isLoading,
  onCancel,
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<any>({
    resolver: zodResolver(equipamentoSchema as any),
    defaultValues: {
      patrimonio: defaultValues?.patrimonio ?? "",
      serial: defaultValues?.serial ?? "",
      tipo: defaultValues?.tipo ?? "COMPUTADOR",
      marca: defaultValues?.marca ?? "",
      modelo: defaultValues?.modelo ?? "",
      especificacoes: defaultValues?.especificacoes ?? "",
      status: defaultValues?.status ?? "ATIVO",
      observacoes: defaultValues?.observacoes ?? "",
    },
  });

  const tipoValue = watch("tipo");
  const statusValue = watch("status");

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Patrimonio</Label>
          <Input {...register("patrimonio")} disabled={isLoading} placeholder="Ex: PREF-2023-001" />
          {errors.patrimonio && (
            <p className="text-xs text-destructive">{errors.patrimonio.message as string}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Numero de Serie</Label>
          <Input {...register("serial")} disabled={isLoading} placeholder="Ex: SN123456789" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Tipo *</Label>
          <Select
            disabled={isLoading}
            value={tipoValue}
            onValueChange={(val) => setValue("tipo", val)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o tipo" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(tipoEquipamentoConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>
                  {config.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Marca *</Label>
          <Input {...register("marca")} disabled={isLoading} placeholder="Ex: Dell" />
          {errors.marca && (
            <p className="text-xs text-destructive">{errors.marca.message as string}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Modelo *</Label>
          <Input {...register("modelo")} disabled={isLoading} placeholder="Ex: OptiPlex 3090" />
          {errors.modelo && (
            <p className="text-xs text-destructive">{errors.modelo.message as string}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Especificacoes Tecnicas</Label>
        <Textarea
          {...register("especificacoes")}
          rows={2}
          disabled={isLoading}
          placeholder="Ex: Intel Core i5 10a Gen, 16GB RAM, 512GB SSD..."
        />
      </div>

      <div className="space-y-1.5">
        <Label>Status *</Label>
        <Select
          disabled={isLoading}
          value={statusValue}
          onValueChange={(val) => setValue("status", val)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Status atual" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ATIVO">Ativo</SelectItem>
            <SelectItem value="EMPRESTADO">Emprestado</SelectItem>
            <SelectItem value="EM_MANUTENCAO">Em Manutencao</SelectItem>
            <SelectItem value="INATIVO">Inativo</SelectItem>
            <SelectItem value="DESCARTADO">Descartado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4 border-t">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
            className="sm:w-auto w-full"
          >
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isLoading} className="sm:w-auto w-full gradient-primary">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" /> Salvar Equipamento
            </>
          )}
        </Button>
      </div>
    </form>
  );
};
