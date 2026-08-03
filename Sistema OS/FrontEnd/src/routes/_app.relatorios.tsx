import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ShieldAlert } from "lucide-react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  Star,
  Ticket,
  Printer,
} from "lucide-react";
import { usePermission } from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";
import { generateRelatorioPDF } from "@/utils/pdfGenerator";

function ForbiddenPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <ShieldAlert className="mx-auto h-16 w-16 text-destructive mb-4" />
        <h1 className="text-6xl font-bold text-destructive">403</h1>
        <h2 className="mt-4 text-xl font-semibold">Acesso negado</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Você não tem permissão para acessar os relatórios. Entre em contato com o administrador do
          sistema.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link to="/dashboard">Ir ao Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import {
  dashboardService,
  ChamadosPorPeriodo,
  ChamadosPorPrioridade,
} from "../services/dashboard.service";
import { relatoriosService } from "../services/relatorios.service";
import { toast } from "sonner";
import { StatCard } from "@/components/dashboard/StatCard";
import type { Prioridade } from "@/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/relatorios")({
  head: () => ({ meta: [{ title: "Relatórios · Sistema de OS" }] }),
  component: Relatorios,
});

function Relatorios() {
  const { canViewRelatorios } = usePermission();
  const hasPermission = canViewRelatorios();

  // 1. Carrega Resumo / KPIs
  const {
    data: resumo,
    isLoading: isLoadingResumo,
    isError: isErrorResumo,
    refetch: refetchResumo,
    isFetching: isFetchingResumo,
  } = useQuery({
    queryKey: ["relatorios-resumo"],
    queryFn: dashboardService.getResumo,
    enabled: hasPermission,
  });

  // 2. Carrega Tendência de Período (Últimos 30 dias)
  const {
    data: trendData = [],
    isLoading: isLoadingTrend,
    isError: isErrorTrend,
    refetch: refetchTrend,
    isFetching: isFetchingTrend,
  } = useQuery<ChamadosPorPeriodo[]>({
    queryKey: ["relatorios-trend"],
    queryFn: () => dashboardService.getChamadosPorPeriodo("mes"),
    enabled: hasPermission,
  });

  // 3. Carrega Departamentos mais ativos
  const {
    data: deptData = [],
    isLoading: isLoadingDept,
    isError: isErrorDept,
    refetch: refetchDept,
    isFetching: isFetchingDept,
  } = useQuery<any[]>({
    queryKey: ["relatorios-depts"],
    queryFn: dashboardService.getDepartamentosComMaisChamados,
    enabled: hasPermission,
  });

  // 4. Carrega Distribuição por Prioridade
  const {
    data: priorityData = [],
    isLoading: isLoadingPriority,
    isError: isErrorPriority,
    refetch: refetchPriority,
    isFetching: isFetchingPriority,
  } = useQuery<ChamadosPorPrioridade[]>({
    queryKey: ["relatorios-priority"],
    queryFn: dashboardService.getChamadosPorPrioridade,
    enabled: hasPermission,
  });

  // 5. Carrega Tempo Médio de Atendimento (SLA)
  const {
    data: slaData,
    isLoading: isLoadingSla,
    isError: isErrorSla,
    refetch: refetchSla,
    isFetching: isFetchingSla,
  } = useQuery<{ geral: number; porPrioridade: any }>({
    queryKey: ["relatorios-sla"],
    queryFn: dashboardService.getTempoMedioAtendimento,
    enabled: hasPermission,
  });

  const isLoading =
    isLoadingResumo || isLoadingTrend || isLoadingDept || isLoadingPriority || isLoadingSla;
  const isError = isErrorResumo || isErrorTrend || isErrorDept || isErrorPriority || isErrorSla;
  const isFetching =
    isFetchingResumo || isFetchingTrend || isFetchingDept || isFetchingPriority || isFetchingSla;

  const handleRefetchAll = () => {
    refetchResumo();
    refetchTrend();
    refetchDept();
    refetchPriority();
    refetchSla();
    toast.success("Métricas atualizadas com sucesso!");
  };

  // Mapeamentos para Gráficos
  const mappedTrendData = useMemo(() => {
    return trendData.map((d) => ({
      mes: new Date(d.data + "T00:00:00").toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "short",
      }),
      abertos: d.total,
      finalizados: d.finalizados,
    }));
  }, [trendData]);

  const mappedDeptData = useMemo(() => {
    return deptData.map((d) => ({
      nome: d.sigla || (d.nome.length > 12 ? d.nome.substring(0, 10) + "..." : d.nome),
      valor: d._count?.chamados ?? 0,
    }));
  }, [deptData]);

  const mappedPriorityData = useMemo(() => {
    const priorityLabels: Record<Prioridade, string> = {
      BAIXA: "Baixa",
      MEDIA: "Média",
      ALTA: "Alta",
      URGENTE: "Urgente",
    };
    const priorityColors: Record<Prioridade, string> = {
      BAIXA: "var(--color-info)",
      MEDIA: "var(--color-warning)",
      ALTA: "var(--color-primary)",
      URGENTE: "var(--color-destructive)",
    };

    return priorityData.map((p) => {
      const label = priorityLabels[p.prioridade as Prioridade] || p.prioridade;
      const color = priorityColors[p.prioridade as Prioridade] || "#cbd5e1";
      return {
        nome: label,
        valor: p.total,
        cor: color,
      };
    });
  }, [priorityData]);

  // Formatação do SLA
  const formattedSla = useMemo(() => {
    const totalMinutos = slaData?.geral ?? 0;
    if (totalMinutos === 0) return "—";
    const horas = Math.floor(totalMinutos / 60);
    const minutos = totalMinutos % 60;
    return horas > 0 ? `${horas}h ${minutos}m` : `${minutos}m`;
  }, [slaData]);

  const { user } = useAuth();

  // Ação de Exportar — PDF, Excel e CSV completos
  const handleExport = async (format: "pdf" | "excel" | "csv") => {
    try {
      const data = await relatoriosService.getListaChamadosDetalhada({});
      const rows: any[] = Array.isArray(data) ? data : [];

      if (format === "pdf") {
        toast.loading("Gerando relatório gerencial em PDF...", { id: "export-pdf" });
        generateRelatorioPDF({
          resumo,
          priorityData,
          deptData,
          slaFormatted: formattedSla,
          chamadosList: rows,
          usuarioNome: user?.nome,
        });
        toast.success("PDF gerado e baixado com sucesso!", { id: "export-pdf" });
        return;
      }

      if (rows.length === 0) {
        toast.warning("Nenhum chamado encontrado para exportar.");
        return;
      }

      if (format === "excel" || format === "csv") {
        const headers = [
          "Número",
          "Título",
          "Status",
          "Prioridade",
          "Categoria",
          "Solicitante",
          "Técnico",
          "Departamento",
          "Data Abertura",
          "Data Conclusão",
        ];
        const csvRows = [
          headers.join(";"),
          ...rows.map((c: any) =>
            [
              c.numero ?? "",
              `"${(c.titulo ?? "").replace(/"/g, '""')}"`,
              c.status ?? "",
              c.prioridade ?? "",
              c.categoria ?? "",
              c.solicitante?.nome ?? "",
              c.tecnico?.nome ?? "",
              c.departamento?.nome ?? "",
              c.dataAbertura ? new Date(c.dataAbertura).toLocaleDateString("pt-BR") : "",
              c.dataConclusao ? new Date(c.dataConclusao).toLocaleDateString("pt-BR") : "",
            ].join(";")
          ),
        ];

        const csvContent = "\uFEFF" + csvRows.join("\n");
        const extension = format === "excel" ? "xls" : "csv";
        const mimeType = format === "excel" ? "application/vnd.ms-excel;charset=utf-8;" : "text/csv;charset=utf-8;";
        const blob = new Blob([csvContent], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `relatorio_chamados_${new Date().toISOString().slice(0, 10)}.${extension}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast.success(`Relatório em ${format.toUpperCase()} exportado com ${rows.length} registros!`);
      }
    } catch (err) {
      console.error(err);
      toast.error("Erro ao exportar dados.");
    }
  };

  if (!hasPermission) {
    return <ForbiddenPage />;
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Relatórios</h1>
          <p className="text-sm text-muted-foreground">
            Indicadores e KPIs operacionais em tempo real
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleRefetchAll} disabled={isFetching}>
            <RefreshCw className={cn("mr-2 h-4 w-4", isFetching && "animate-spin")} />
            Atualizar
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
            <FileText className="mr-2 h-4 w-4 text-red-500" /> Exportar PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
            <FileSpreadsheet className="mr-2 h-4 w-4 text-emerald-500" /> Excel
          </Button>
          <Button
            className="gradient-primary text-primary-foreground hover-lift"
            size="sm"
            onClick={() => handleExport("csv")}
          >
            <Download className="mr-2 h-4 w-4" /> CSV
          </Button>
        </div>
      </div>

      {/* Renderização de Erro */}
      {isError && (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-destructive/20 bg-destructive/5">
          <AlertCircle className="h-10 w-10 text-destructive mb-3" />
          <h3 className="font-semibold text-lg text-destructive">Falha ao carregar métricas</h3>
          <p className="text-sm text-muted-foreground max-w-sm mt-1">
            Houve um problema de conexão ao buscar os indicadores operacionais no servidor.
          </p>
          <Button variant="outline" className="mt-4" onClick={handleRefetchAll}>
            Tentar Novamente
          </Button>
        </Card>
      )}

      {/* KPIs (Stat Cards) */}
      {!isError && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} className="p-5 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-3 w-40" />
              </Card>
            ))
          ) : (
            <>
              <StatCard
                title="Total de chamados"
                value={String(resumo?.totalChamados ?? 0)}
                icon={Ticket}
                tone="primary"
              />
              <StatCard
                title="Taxa de resolução"
                value={`${resumo?.taxaResolucao ?? 0}%`}
                icon={CheckCircle2}
                tone="success"
              />
              <StatCard title="SLA médio" value={formattedSla} icon={Clock} tone="info" />
              <StatCard
                title="Satisfação"
                value="4.8"
                delta="de 5.0 estrelas (Simulado)"
                icon={Star}
                tone="warning"
              />
            </>
          )}
        </div>
      )}

      {/* Gráficos */}
      {!isError && !isLoading && (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Gráfico 1: Tendência */}
          <Card className="p-5">
            <h3 className="font-semibold">Tendência Diária</h3>
            <p className="mb-4 text-xs text-muted-foreground">
              Volume de aberturas vs finalizações nos últimos 30 dias
            </p>
            <div className="h-72">
              {mappedTrendData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Sem dados disponíveis
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mappedTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="mes" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-popover)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="abertos"
                      name="Abertos"
                      stroke="var(--color-primary)"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="finalizados"
                      name="Finalizados"
                      stroke="var(--color-success)"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          {/* Gráfico 2: Secretarias */}
          <Card className="p-5">
            <h3 className="font-semibold">Volume por Secretaria</h3>
            <p className="mb-4 text-xs text-muted-foreground">
              Distribuição de chamados entre os setores mais ativos
            </p>
            <div className="h-72">
              {mappedDeptData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Sem dados disponíveis
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mappedDeptData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis type="number" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis
                      type="category"
                      dataKey="nome"
                      stroke="var(--color-muted-foreground)"
                      fontSize={12}
                      width={80}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-popover)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                      }}
                    />
                    <Bar
                      dataKey="valor"
                      name="Chamados"
                      fill="var(--color-primary)"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          {/* Gráfico 3: Prioridades */}
          <Card className="p-5 lg:col-span-2">
            <h3 className="font-semibold">Distribuição por Prioridade</h3>
            <p className="mb-4 text-xs text-muted-foreground">
              Visão consolidada da criticidade das demandas registradas
            </p>
            <div className="h-72">
              {mappedPriorityData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Sem dados disponíveis
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={mappedPriorityData}
                      dataKey="valor"
                      nameKey="nome"
                      outerRadius={100}
                      label
                    >
                      {mappedPriorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.cor} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-popover)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
