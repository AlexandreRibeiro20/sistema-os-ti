import React, { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Monitor, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { authService, RegisterData } from "../services/auth.service";
import api from "../services/api";
import { toast } from "sonner";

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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-2xl">
        <div className="flex justify-center text-blue-600">
          <Monitor size={48} strokeWidth={1.5} />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900">Criar minha conta</h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Solicite acesso ao Sistema de Gerenciamento de Ordens de Serviço
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-2xl">
        <div className="bg-white py-8 px-4 shadow-xl shadow-slate-200/50 sm:rounded-xl sm:px-10 border border-slate-100 animate-in fade-in zoom-in-95 duration-300">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="nome" className="block text-sm font-medium text-slate-700">Nome Completo *</label>
                <div className="mt-1">
                  <input id="nome" name="nome" type="text" required minLength={5} value={formData.nome} onChange={handleChange} className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3" />
                </div>
              </div>

              <div>
                <label htmlFor="cpf" className="block text-sm font-medium text-slate-700">CPF *</label>
                <div className="mt-1">
                  <input id="cpf" name="cpf" type="text" required value={formData.cpf} onChange={handleChange} placeholder="000.000.000-00" maxLength={14} className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3" />
                </div>
              </div>

              <div>
                <label htmlFor="telefone" className="block text-sm font-medium text-slate-700">Telefone</label>
                <div className="mt-1">
                  <input id="telefone" name="telefone" type="text" value={formData.telefone} onChange={handleChange} placeholder="(00) 00000-0000" maxLength={15} className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3" />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">E-mail Institucional *</label>
                <div className="mt-1">
                  <input id="email" name="email" type="email" required value={formData.email} onChange={handleChange} placeholder="seu.nome@prefeitura.gov.br" className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3" />
                </div>
              </div>

              <div>
                <label htmlFor="departamentoId" className="block text-sm font-medium text-slate-700">Secretaria / Departamento *</label>
                <div className="mt-1">
                  <select id="departamentoId" name="departamentoId" required value={formData.departamentoId} onChange={handleChange} className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3">
                    <option value="">Selecione...</option>
                    {departamentos.map((d: any) => (
                      <option key={d.id} value={d.id}>{d.nome} {d.sigla ? `(${d.sigla})` : ""}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="cargo" className="block text-sm font-medium text-slate-700">Cargo</label>
                <div className="mt-1">
                  <input id="cargo" name="cargo" type="text" value={formData.cargo} onChange={handleChange} className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3" />
                </div>
              </div>

              <div>
                <label htmlFor="senha" className="block text-sm font-medium text-slate-700">Senha *</label>
                <div className="mt-1">
                  <input id="senha" name="senha" type="password" required value={formData.senha} onChange={handleChange} className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3" />
                </div>
                <div className="mt-2 text-xs grid grid-cols-2 gap-1 text-slate-500">
                  <div className={`flex items-center gap-1 ${isPasswordValid.length ? 'text-green-600' : ''}`}>
                    {isPasswordValid.length ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Mínimo 8 caracteres
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.uppercase ? 'text-green-600' : ''}`}>
                    {isPasswordValid.uppercase ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Letra maiúscula
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.lowercase ? 'text-green-600' : ''}`}>
                    {isPasswordValid.lowercase ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Letra minúscula
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.number ? 'text-green-600' : ''}`}>
                    {isPasswordValid.number ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Um número
                  </div>
                  <div className={`flex items-center gap-1 ${isPasswordValid.special ? 'text-green-600' : ''}`}>
                    {isPasswordValid.special ? <CheckCircle2 size={12} /> : <XCircle size={12} />} Caractere especial
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="confirmarSenha" className="block text-sm font-medium text-slate-700">Confirmar Senha *</label>
                <div className="mt-1">
                  <input id="confirmarSenha" name="confirmarSenha" type="password" required value={formData.confirmarSenha} onChange={handleChange} className="focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors px-3" />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input id="aceiteVeracidade" name="aceiteVeracidade" type="checkbox" required checked={formData.aceiteVeracidade} onChange={(e) => handleCheckboxChange("aceiteVeracidade", e.target.checked)} className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-slate-300 rounded" />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="aceiteVeracidade" className="font-medium text-slate-700">Declaro que as informações fornecidas são verdadeiras. *</label>
                </div>
              </div>
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input id="aceiteLgpd" name="aceiteLgpd" type="checkbox" required checked={formData.aceiteLgpd} onChange={(e) => handleCheckboxChange("aceiteLgpd", e.target.checked)} className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-slate-300 rounded" />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="aceiteLgpd" className="font-medium text-slate-700">Li e concordo com a Política de Privacidade (LGPD). *</label>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" />
                    Enviando cadastro...
                  </>
                ) : (
                  "Cadastrar"
                )}
              </button>
              
              <button
                type="button"
                onClick={() => navigate({ to: "/" })}
                className="w-full flex justify-center py-2.5 px-4 border border-slate-300 rounded-md shadow-sm text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                Voltar para Login
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Cadastro;
