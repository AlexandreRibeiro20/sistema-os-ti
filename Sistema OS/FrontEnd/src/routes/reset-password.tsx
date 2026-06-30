import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Building2, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { authService } from "../services/auth.service";

interface ResetSearch {
  token?: string;
}

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>): ResetSearch => ({
    token: (search.token as string) || "",
  }),
  head: () => ({
    meta: [{ title: "Redefinir Senha · Sistema de OS · Prefeitura" }],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token: urlToken } = useSearch({ from: Route.id });
  const [token, setToken] = useState(urlToken || "");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !novaSenha || !confirmarSenha) return;
    if (novaSenha !== confirmarSenha) {
      toast.error("As senhas não conferem.");
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword({ token, novaSenha, confirmarSenha });
      setDone(true);
      toast.success("Senha redefinida com sucesso!");
    } catch (error: any) {
      const msg = error.response?.data?.message || "Erro ao redefinir senha.";
      toast.error(Array.isArray(msg) ? msg[0] : msg);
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

      <Card className="glass animate-scale-in shadow-elegant border-0 p-8 w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-glow">
            <Building2 className="h-6 w-6 text-primary-foreground" />
          </div>
          <h2 className="text-xl font-semibold">Redefinir senha</h2>
          <p className="text-sm text-muted-foreground">
            {done ? "Senha alterada com sucesso." : "Digite sua nova senha."}
          </p>
        </div>

        {done ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2 py-4">
              <ShieldCheck className="h-12 w-12 text-success" />
              <p className="text-sm text-muted-foreground text-center">
                Sua senha foi redefinida. Faça login com a nova senha.
              </p>
            </div>
            <Button
              className="w-full gradient-primary text-primary-foreground shadow-elegant"
              onClick={() => navigate({ to: "/" })}
            >
              Ir para o login
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="token">Token de recuperação</Label>
              <Input
                id="token"
                type="text"
                placeholder="Cole o token recebido por e-mail"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="novaSenha">Nova senha</Label>
              <div className="relative">
                <Input
                  id="novaSenha"
                  type={show ? "text" : "password"}
                  placeholder="Mínimo 8 caracteres"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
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
            <div className="space-y-2">
              <Label htmlFor="confirmarSenha">Confirmar nova senha</Label>
              <Input
                id="confirmarSenha"
                type={show ? "text" : "password"}
                placeholder="Repita a nova senha"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full gradient-primary text-primary-foreground shadow-elegant"
              disabled={loading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Redefinir senha"}
            </Button>
            <Link
              to="/"
              className="flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-primary"
            >
              <ArrowLeft className="h-3 w-3" /> Voltar ao login
            </Link>
          </form>
        )}
      </Card>
    </div>
  );
}
