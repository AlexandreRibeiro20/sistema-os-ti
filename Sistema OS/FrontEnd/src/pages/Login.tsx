import React, { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useNavigate, Navigate } from "@tanstack/react-router";
import { Lock, Mail, Loader2, Monitor } from "lucide-react";

export const Login = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Se já estiver logado, redireciona conforme o perfil
  if (isAuthenticated) {
    const defaultRoute = user?.role?.slug === "usuario" ? "/chamados" : "/dashboard";
    return <Navigate to={defaultRoute} />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !senha) return;

    setIsLoading(true);
    try {
      await login({ email, senha });
      const storedUserStr = localStorage.getItem("@OS-TI:user");
      const storedUser = storedUserStr ? JSON.parse(storedUserStr) : null;
      const defaultRoute = storedUser?.role?.slug === "usuario" ? "/chamados" : "/dashboard";
      navigate({ to: defaultRoute });
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center text-blue-600">
          <Monitor size={48} strokeWidth={1.5} />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900">OS-TI Municipal</h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Sistema de Gerenciamento de Ordens de Serviço
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl shadow-slate-200/50 sm:rounded-xl sm:px-10 border border-slate-100 animate-in fade-in zoom-in-95 duration-300">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                E-mail institucional
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors"
                  placeholder="admin@prefeitura.gov.br"
                />
              </div>
            </div>

            <div>
              <label htmlFor="senha" className="block text-sm font-medium text-slate-700">
                Senha
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="senha"
                  name="senha"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-10 sm:text-sm border-slate-300 rounded-md h-11 border bg-slate-50 transition-colors"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" />
                    Autenticando...
                  </>
                ) : (
                  "Entrar no Sistema"
                )}
              </button>
            </div>
            
            <div className="pt-4 border-t border-slate-100 flex flex-col gap-3 text-center text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">Primeiro acesso ao sistema?</span>
                <button
                  type="button"
                  onClick={() => navigate({ to: "/cadastro" })}
                  className="font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors text-sm flex items-center gap-1"
                >
                  Primeiro Acesso / Criar Conta &rarr;
                </button>
              </div>
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => navigate({ to: "/forgot-password" })}
                  className="text-xs text-slate-500 hover:text-slate-700 hover:underline transition-colors"
                >
                  Esqueceu sua senha?
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
