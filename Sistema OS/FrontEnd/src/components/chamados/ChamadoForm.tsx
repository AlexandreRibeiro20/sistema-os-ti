import React, { useState } from "react";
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
import { Loader2, Paperclip, Save } from "lucide-react";
import { FileUpload } from "@/components/upload/FileUpload";
import type { UploadedFile } from "@/services/uploads.service";
import type { Chamado } from "@/types";

// ─── Schema ──────────────────────────────────────────────────────────────────

const createSchema = z.object({
  titulo: z.string().min(5, "Título deve ter no mínimo 5 caracteres"),
  descricao: z.string().min(10, "Descrição deve ter no mínimo 10 caracteres"),
  categoria: z.enum([
    "HARDWARE",
    "SOFTWARE",
    "REDE",
    "IMPRESSORA",
    "EMAIL",
    "ACESSO_SISTEMA",
    "INSTALACAO",
    "MANUTENCAO_PREVENTIVA",
    "SEGURANCA",
    "OUTRO",
  ]),
  prioridade: z.enum(["BAIXA", "MEDIA", "ALTA", "URGENTE"]),
  equipamentoId: z.string().optional(),
  departamentoId: z.string().optional(),
});

const editSchema = createSchema.omit({ categoria: true }).extend({
  categoria: z
    .enum([
      "HARDWARE",
      "SOFTWARE",
      "REDE",
      "IMPRESSORA",
      "EMAIL",
      "ACESSO_SISTEMA",
      "INSTALACAO",
      "MANUTENCAO_PREVENTIVA",
      "SEGURANCA",
      "OUTRO",
    ])
    .optional(),
  status: z.enum([
    "ABERTO",
    "EM_ANDAMENTO",
    "AGUARDANDO_PECA",
    "AGUARDANDO_USUARIO",
    "FINALIZADO",
    "CANCELADO",
  ]),
  solucao: z.string().optional(),
});

type CreateFormValues = z.infer<typeof createSchema>;
type EditFormValues = z.infer<typeof editSchema>;
type AnyFormValues = CreateFormValues | EditFormValues;

// ─── Props ────────────────────────────────────────────────────────────────────

interface ChamadoFormProps {
  mode: "create" | "edit";
  defaultValues?: Partial<Chamado>;
  onSubmit: (data: any) => Promise<void>;
  isLoading?: boolean;
  onCancel?: () => void;
}

// ─── Sub-components helpers ───────────────────────────────────────────────────

function FormField({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <span>⚠</span> {error}
        </p>
      )}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ChamadoForm: React.FC<ChamadoFormProps> = ({
  mode,
  defaultValues,
  onSubmit,
  isLoading,
  onCancel,
}) => {
  const schema = mode === "edit" ? editSchema : createSchema;

  // Arquivos enviados na sessão atual
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<any>({
    // Cast necessário: @hookform/resolvers v5 espera Zod v4, mas o projeto usa Zod v3
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema as any),
    defaultValues:
      mode === "edit"
        ? {
            titulo: defaultValues?.titulo ?? "",
            descricao: defaultValues?.descricao ?? "",
            categoria: (defaultValues?.categoria as any) ?? "OUTRO",
            prioridade: (defaultValues?.prioridade as any) ?? "MEDIA",
            status: (defaultValues?.status as any) ?? "ABERTO",
            solucao: (defaultValues as any)?.solucao ?? "",
            equipamentoId: defaultValues?.equipamentoId ?? "",
            departamentoId: defaultValues?.departamentoId ?? "",
          }
        : {
            titulo: "",
            descricao: "",
            categoria: "OUTRO",
            prioridade: "MEDIA",
            equipamentoId: "",
            departamentoId: "",
          },
  });

  const categoriaValue = watch("categoria");
  const prioridadeValue = watch("prioridade");
  const statusValue = watch("status");

  // Inclui URLs dos anexos no payload do submit
  const handleFormSubmit = async (data: any) => {
    const payload = {
      ...data,
      anexos: uploadedFiles.map((f) => ({
        url: f.url,
        filename: f.filename,
        nomeOriginal: f.originalName,
        mimeType: f.mimeType,
        tamanho: f.size,
      })),
    };
    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      {/* Título */}
      <FormField label="Título do problema" required error={errors.titulo?.message as string}>
        <Input
          {...register("titulo")}
          placeholder="Ex: Computador não liga ao pressionar o botão"
          disabled={isLoading}
          className="transition-all focus:ring-2"
        />
      </FormField>

      {/* Categoria + Prioridade */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Categoria" required error={errors.categoria?.message as string}>
          <Select
            disabled={isLoading}
            value={categoriaValue}
            onValueChange={(val) => setValue("categoria", val as any)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="HARDWARE">🖥️ Hardware</SelectItem>
              <SelectItem value="SOFTWARE">💾 Software</SelectItem>
              <SelectItem value="REDE">🌐 Rede / Internet</SelectItem>
              <SelectItem value="IMPRESSORA">🖨️ Impressora</SelectItem>
              <SelectItem value="EMAIL">📧 E-mail</SelectItem>
              <SelectItem value="ACESSO_SISTEMA">🔐 Acesso a Sistema</SelectItem>
              <SelectItem value="INSTALACAO">⚙️ Instalação</SelectItem>
              <SelectItem value="MANUTENCAO_PREVENTIVA">🔧 Manutenção Preventiva</SelectItem>
              <SelectItem value="SEGURANCA">🛡️ Segurança</SelectItem>
              <SelectItem value="OUTRO">📋 Outro</SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        <FormField label="Prioridade" required error={errors.prioridade?.message as string}>
          <Select
            disabled={isLoading}
            value={prioridadeValue}
            onValueChange={(val) => setValue("prioridade", val as any)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a prioridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BAIXA">⬇️ Baixa</SelectItem>
              <SelectItem value="MEDIA">➡️ Média</SelectItem>
              <SelectItem value="ALTA">⬆️ Alta</SelectItem>
              <SelectItem value="URGENTE">⚡ Urgente</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </div>

      {/* Status (apenas em edição) */}
      {mode === "edit" && (
        <FormField label="Status do chamado" error={errors.status?.message as string}>
          <Select
            disabled={isLoading}
            value={statusValue}
            onValueChange={(val) => setValue("status", val as any)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ABERTO">🔵 Aberto</SelectItem>
              <SelectItem value="EM_ANDAMENTO">🟣 Em andamento</SelectItem>
              <SelectItem value="AGUARDANDO_PECA">🟡 Aguardando peça</SelectItem>
              <SelectItem value="AGUARDANDO_USUARIO">🟠 Aguardando usuário</SelectItem>
              <SelectItem value="FINALIZADO">🟢 Finalizado</SelectItem>
              <SelectItem value="CANCELADO">🔴 Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      )}

      {/* Descrição */}
      <FormField label="Descrição detalhada" required error={errors.descricao?.message as string}>
        <Textarea
          {...register("descricao")}
          rows={4}
          placeholder="Descreva o problema com o máximo de detalhes possível. Inclua mensagens de erro, horário e equipamento afetado."
          disabled={isLoading}
          className="resize-none transition-all focus:ring-2"
        />
      </FormField>

      {/* Solução (apenas em edição quando finalizando) */}
      {mode === "edit" && (
        <FormField label="Solução aplicada" error={errors.solucao?.message as string}>
          <Textarea
            {...register("solucao")}
            rows={3}
            placeholder="Descreva a solução aplicada (opcional, recomendado ao finalizar)..."
            disabled={isLoading}
            className="resize-none transition-all focus:ring-2"
          />
        </FormField>
      )}

      {/* Anexos */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-slate-500" />
          <span className="text-sm font-medium text-slate-700">Anexos</span>
          {uploadedFiles.length > 0 && (
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
              {uploadedFiles.length} enviado{uploadedFiles.length > 1 ? "s" : ""}
            </span>
          )}
        </div>
        <FileUpload
          disabled={isLoading}
          maxFiles={5}
          onUploadComplete={(files) =>
            setUploadedFiles((prev) => [
              ...prev,
              ...files.filter((f) => !prev.some((p) => p.filename === f.filename)),
            ])
          }
        />
      </div>

      {/* Botões */}
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t">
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
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              {mode === "edit" ? "Salvar alterações" : "Abrir chamado"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
};
