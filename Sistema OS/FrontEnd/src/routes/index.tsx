import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { useAuth } from "../hooks/useAuth";
import { Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: "Login · Sistema de OS · Prefeitura" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();

  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  async function handleDirectAccess() {
    setDemoLoading(true);
    try {
      await login({ email: "admin@prefeitura.gov.br", senha: "Admin@123" });
      navigate({ to: "/dashboard" });
    } catch {
      toast.error("Erro no acesso direto. Tente fazer login manualmente.");
    } finally {
      setDemoLoading(false);
    }
  }

  if (isAuthenticated) {
    const defaultRoute = user?.role?.slug === "usuario" ? "/chamados" : "/dashboard";
    return <Navigate to={defaultRoute} />;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !senha) return;

    setLoading(true);
    try {
      await login({ email, senha });
      const storedUserStr = localStorage.getItem("@OS-TI:user");
      const storedUser = storedUserStr ? JSON.parse(storedUserStr) : null;
      const defaultRoute = storedUser?.role?.slug === "usuario" ? "/chamados" : "/dashboard";
      navigate({ to: defaultRoute });
    } catch (error) {
      // O erro já é mostrado via toast pelo AuthContext
      console.error("Erro no login", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div className="gradient-hero absolute inset-0 -z-10" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,transparent_30%,var(--background)_75%)]" />
      <div className="absolute -top-32 -left-32 -z-10 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 -z-10 h-96 w-96 rounded-full bg-primary-glow/20 blur-3xl" />

      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-2">
        <div className="hidden flex-col justify-between p-2 lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-glow">
              <Building2 className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Prefeitura Municipal</p>
              <p className="text-lg font-semibold">Departamento de TI</p>
            </div>
          </div>
          <div className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight">
              Sistema de <span className="text-gradient">Ordem de Serviço</span> para gestão técnica
            </h1>
            <p className="max-w-md text-muted-foreground">
              Plataforma moderna para abertura, acompanhamento e resolução de chamados técnicos das
              secretarias municipais.
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-success" />
              Acesso restrito · servidores autorizados
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Prefeitura Municipal
          </div>
        </div>

        <Card className="glass animate-scale-in shadow-elegant border-0 p-8">
          <div className="mb-6 flex flex-col items-center gap-2 text-center lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-glow">
              <Building2 className="h-6 w-6 text-primary-foreground" />
            </div>
            <h2 className="text-lg font-semibold">PMU · Sistema de OS</h2>
          </div>
          <h2 className="text-2xl font-semibold">Entrar na sua conta</h2>
          <p className="mt-1 text-sm text-muted-foreground">Use suas credenciais institucionais</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user">E-mail</Label>
              <Input
                id="user"
                type="email"
                placeholder="admin@prefeitura.gov.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="pwd">Senha</Label>
                <button
                  type="button"
                  className="text-xs text-primary hover:underline"
                  onClick={() => navigate({ to: "/forgot-password" })}
                >
                  Esqueci minha senha
                </button>
              </div>
              <div className="relative">
                <Input
                  id="pwd"
                  type={show ? "text" : "password"}
                  placeholder="••••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              className="w-full gradient-primary text-primary-foreground shadow-elegant"
              disabled={loading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Entrar"}
            </Button>
          </form>

          <div className="mt-6 pt-4 border-t border-border/50 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Primeiro acesso ao sistema?</span>
              <button
                type="button"
                onClick={() => navigate({ to: "/cadastro" })}
                className="font-semibold text-primary hover:underline transition-colors"
              >
                Primeiro Acesso / Criar Conta &rarr;
              </button>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Demonstração —{" "}
            <span className="text-muted-foreground">admin@prefeitura.gov.br / Admin@123</span> ·{" "}
            <button
              type="button"
              onClick={handleDirectAccess}
              disabled={demoLoading}
              className="text-primary hover:underline"
            >
              {demoLoading ? <Loader2 className="h-3 w-3 animate-spin inline" /> : "acesso direto"}
            </button>
          </p>
        </Card>
      </div>
    </div>
  );
}
