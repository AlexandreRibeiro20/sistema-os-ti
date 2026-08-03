import React, { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Building2, Loader2, CheckCircle2, XCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { authService, RegisterData } from "../services/auth.service";
import api from "../services/api";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export const Cadastro = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<RegisterData>({
    nome: "",
    cpf: "",
    email: "",
    telefone: "",
    departamentoId: "",
    cargo: "",
    matricula: "",
    senha: "",
    confirmarSenha: "",
    aceiteVeracidade: false,
    aceiteLgpd: false,
  });

  const [departamentos, setDepartamentos] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [cpfChecking, setCpfChecking] = useState(false);
  const [cpfStatus, setCpfStatus] = useState<"idle" | "valid" | "invalid" | "conflict">("idle");
  const [cpfMessage, setCpfMessage] = useState("");

  useEffect(() => {
    // Carregar departamentos do backend para popular o select
    const fetchDepartamentos = async () => {
      try {
        const response = await api.get("/departamentos");
        const data = response.data?.data || response.data || [];
        setDepartamentos(Array.isArray(data) ? data : data.items || []);
      } catch (error) {
        console.error("Erro ao carregar departamentos", error);
      }
    };
    fetchDepartamentos();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    let finalValue = value;

    if (type === "checkbox") {
      finalValue = (e.target as HTMLInputElement).checked as any;
    } else if (name === "cpf") {
      finalValue = value.replace(/\D/g, "").slice(0, 11);
      finalValue = finalValue.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    } else if (name === "telefone") {
      finalValue = value.replace(/\D/g, "").slice(0, 11);
      if (finalValue.length > 10) {
        finalValue = finalValue.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
      } else if (finalValue.length > 6) {
        finalValue = finalValue.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3");
      } else if (finalValue.length > 2) {
        finalValue = finalValue.replace(/(\d{2})(\d{0,5})/, "($1) $2");
      }
    }

    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData((prev) => ({ ...prev, [name]: checked }));
  };

  const handleCpfBlur = async () => {
    const cleanCpf = formData.cpf.replace(/\D/g, "");
    if (!cleanCpf) return;

    if (cleanCpf.length !== 11) {
      setCpfStatus("invalid");
      setCpfMessage("CPF incompleto");
      return;
    }

    setCpfChecking(true);
    setCpfStatus("idle");
    setCpfMessage("");

    try {
      const result = await authService.checkCpf(cleanCpf);
      if (!result.valid) {
        setCpfStatus("invalid");
        setCpfMessage(result.message || "CPF inválido");
      } else if (result.exists) {
        setCpfStatus("conflict");
        setCpfMessage(result.message || "CPF já possui cadastro no sistema");
      } else {
        setCpfStatus("valid");
        setCpfMessage(result.message || "CPF liberado para primeiro acesso");
      }
    } catch (error: any) {
      if (error.response?.status === 400 && error.response?.data?.message === "CPF inválido.") {
        setCpfStatus("invalid");
        setCpfMessage("CPF inválido");
      } else if (error.response?.status === 409) {
        setCpfStatus("conflict");
        setCpfMessage(error.response?.data?.message || "CPF já está em uso");
      } else {
        console.error("Erro ao verificar CPF", error);
      }
    } finally {
      setCpfChecking(false);
    }
  };

  const isPasswordValid = {
    length: formData.senha.length >= 8,
    lowercase: /[a-z]/.test(formData.senha),
    uppercase: /[A-Z]/.test(formData.senha),
    number: /\d/.test(formData.senha),
    special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]+/.test(formData.senha),
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Limpar máscaras antes de enviar
    const submitData = {
      ...formData,
      cpf: formData.cpf.replace(/\D/g, ""),
      telefone: formData.telefone ? formData.telefone.replace(/\D/g, "") : undefined,
    };

    if (submitData.senha !== submitData.confirmarSenha) {
      toast.error("As senhas não conferem!");
      return;
    }

    if (cpfStatus === "conflict" || cpfStatus === "invalid") {
      toast.error("Por favor, informe um CPF válido e sem cadastro anterior.");
      return;
    }

    if (!submitData.aceiteVeracidade || !submitData.aceiteLgpd) {
      toast.error("Você deve concordar com os termos obrigatórios!");
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.register(submitData);
      toast.success(response.message || "Cadastro realizado com sucesso!");
      navigate({ to: "/" });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao realizar cadastro.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div className="gradient-hero absolute inset-0 -z-10" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,transparent_30%,var(--background)_75%)]" />
      <div className="absolute -top-32 -left-32 -z-10 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 -z-10 h-96 w-96 rounded-full bg-primary-glow/20 blur-3xl" />

      <div className="w-full max-w-2xl">
        <div className="mb-6 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-glow mb-3">
            <Building2 className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">Primeiro Acesso / Criar Conta</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Solicitação de cadastro de servidor para o Sistema de OS da Prefeitura Municipal
          </p>
        </div>

        <Card className="glass animate-scale-in shadow-elegant border-border/40 p-6 sm:p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-y-5 gap-x-4 sm:grid-cols-2">
              <div className="sm:col-span-2 space-y-2">
                <Label htmlFor="nome" className="text-foreground font-medium">Nome Completo *</Label>
                <Input
                  id="nome"
                  name="nome"
                  type="text"
                  required
                  minLength={5}
                  value={formData.nome}
                  onChange={handleChange}
                  placeholder="Nome completo do servidor"
                  className="bg-background/80 border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cpf" className="text-foreground font-medium">CPF (Primeiro Acesso) *</Label>
                <div className="relative">
                  <Input
                    id="cpf"
                    name="cpf"
                    type="text"
                    required
                    value={formData.cpf}
                    onChange={(e) => {
                      handleChange(e);
                      if (cpfStatus !== "idle") {
                        setCpfStatus("idle");
                        setCpfMessage("");
                      }
                    }}
                    onBlur={handleCpfBlur}
                    placeholder="000.000.000-00"
                    maxLength={14}
                    className={`bg-background/80 text-foreground placeholder:text-muted-foreground pr-9 ${
                      cpfStatus === "conflict" || cpfStatus === "invalid"
                        ? "border-destructive focus-visible:ring-destructive"
                        : cpfStatus === "valid"
                        ? "border-emerald-500 focus-visible:ring-emerald-500"
                        : "border-input"
                    }`}
                  />
                  {cpfChecking && (
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  )}
                </div>
                {cpfMessage && (
                  <p className={`text-xs font-medium ${cpfStatus === "valid" ? "text-emerald-400" : "text-destructive"}`}>
                    {cpfMessage}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefone" className="text-foreground font-medium">Telefone / WhatsApp</Label>
                <Input
                  id="telefone"
                  name="telefone"
                  type="text"
                  value={formData.telefone}
                  onChange={handleChange}
                  placeholder="(00) 00000-0000"
                  maxLength={15}
                  className="bg-background/80 border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <Label htmlFor="email" className="text-foreground font-medium">E-mail Institucional *</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="seu.nome@prefeitura.gov.br"
                  className="bg-background/80 border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="departamentoId" className="text-foreground font-medium">Secretaria / Departamento *</Label>
                <select
                  id="departamentoId"
                  name="departamentoId"
                  required
                  value={formData.departamentoId}
                  onChange={handleChange}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="" className="bg-background text-foreground">Selecione uma secretaria...</option>
                  {departamentos.map((d: any) => (
                    <option key={d.id} value={d.id} className="bg-background text-foreground py-1">
                      {d.nome} {d.sigla ? `(${d.sigla})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cargo" className="text-foreground font-medium">Cargo / Função</Label>
                <Input
                  id="cargo"
                  name="cargo"
                  type="text"
                  value={formData.cargo}
                  onChange={handleChange}
                  placeholder="Ex: Assistente Administrativo"
                  className="bg-background/80 border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="senha" className="text-foreground font-medium">Senha *</Label>
                <Input
                  id="senha"
                  name="senha"
                  type="password"
                  required
                  value={formData.senha}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="bg-background/80 border-input text-foreground placeholder:text-muted-foreground"
                />
                <div className="mt-2 text-xs grid grid-cols-2 gap-1 text-muted-foreground">
                  <div className={`flex items-center gap-1 ${isPasswordValid.length ? 'text-emerald-400 font-medium' : ''}`}>
                    {isPasswordValid.length ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Mínimo 8 caracteres
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.uppercase ? 'text-emerald-400 font-medium' : ''}`}>
                    {isPasswordValid.uppercase ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Letra maiúscula
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.lowercase ? 'text-emerald-400 font-medium' : ''}`}>
                    {isPasswordValid.lowercase ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Letra minúscula
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.number ? 'text-emerald-400 font-medium' : ''}`}>
                    {isPasswordValid.number ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Um número
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.special ? 'text-emerald-400 font-medium' : ''}`}>
                    {isPasswordValid.special ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Caractere especial
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmarSenha" className="text-foreground font-medium">Confirmar Senha *</Label>
                <Input
                  id="confirmarSenha"
                  name="confirmarSenha"
                  type="password"
                  required
                  value={formData.confirmarSenha}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="bg-background/80 border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-border/50">
              <div className="flex items-start gap-3">
                <input
                  id="aceiteVeracidade"
                  name="aceiteVeracidade"
                  type="checkbox"
                  required
                  checked={formData.aceiteVeracidade}
                  onChange={(e) => handleCheckboxChange("aceiteVeracidade", e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-input bg-background text-primary focus:ring-ring"
                />
                <Label htmlFor="aceiteVeracidade" className="text-xs text-muted-foreground leading-snug cursor-pointer">
                  Declaro sob as penas da lei que as informações fornecidas são verdadeiras e pertencem ao meu CPF de servidor público. *
                </Label>
              </div>

              <div className="flex items-start gap-3">
                <input
                  id="aceiteLgpd"
                  name="aceiteLgpd"
                  type="checkbox"
                  required
                  checked={formData.aceiteLgpd}
                  onChange={(e) => handleCheckboxChange("aceiteLgpd", e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-input bg-background text-primary focus:ring-ring"
                />
                <Label htmlFor="aceiteLgpd" className="text-xs text-muted-foreground leading-snug cursor-pointer">
                  Concordo com o tratamento dos meus dados pessoais em conformidade com a Lei Geral de Proteção de Dados (LGPD). *
                </Label>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full gradient-primary text-primary-foreground shadow-elegant font-medium h-11"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin mr-2 h-4 w-4" />
                    Enviando solicitação...
                  </>
                ) : (
                  "Concluir Primeiro Acesso"
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => navigate({ to: "/" })}
                className="w-full text-muted-foreground hover:text-foreground border-border/60"
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para o Login
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default Cadastro;
