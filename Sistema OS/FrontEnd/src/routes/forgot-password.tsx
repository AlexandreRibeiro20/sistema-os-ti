import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Building2, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { authService } from "../services/auth.service";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [{ title: "Recuperar Senha · Sistema de OS · Prefeitura" }],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      const result = await authService.forgotPassword(email);
      setSent(true);
      if (result.devToken) {
        setDevToken(result.devToken);
      }
      toast.success("Instruções enviadas para seu e-mail.");
    } catch (error: any) {
      const msg = error.response?.data?.message || "Erro ao solicitar recuperação.";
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
          <h2 className="text-xl font-semibold">Recuperar senha</h2>
          <p className="text-sm text-muted-foreground">
            {sent
              ? "Verifique sua caixa de entrada para redefinir sua senha."
              : "Digite seu e-mail e enviaremos as instruções."}
          </p>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2 py-4">
              <MailCheck className="h-12 w-12 text-primary" />
              <p className="text-sm text-muted-foreground text-center">
                Se o e-mail estiver cadastrado, você receberá as instruções em breve.
              </p>
            </div>
            {devToken && (
              <div className="rounded-lg bg-muted p-3">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Modo desenvolvimento — token:
                </p>
                <p className="text-sm font-mono break-all">{devToken}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 w-full"
                  onClick={() => navigate({ to: "/reset-password", search: { token: devToken } })}
                >
                  Redefinir senha agora
                </Button>
              </div>
            )}
            <Button variant="outline" className="w-full" onClick={() => navigate({ to: "/" })}>
              Voltar ao login
            </Button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@prefeitura.gov.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full gradient-primary text-primary-foreground shadow-elegant"
              disabled={loading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enviar instruções"}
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
