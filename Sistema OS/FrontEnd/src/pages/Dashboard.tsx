import React from "react";
import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "@/services/dashboard.service";
import { chamadosService } from "@/services/chamados.service";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { MetricCards } from "@/components/dashboard/MetricCards";
import { StatusChart } from "@/components/dashboard/StatusChart";
import { PrioridadeChart } from "@/components/dashboard/PrioridadeChart";
import { TecnicosChart } from "@/components/dashboard/TecnicosChart";
import { RecentesTable } from "@/components/dashboard/RecentesTable";
import { Button } from "@/components/ui/button";
import { RefreshCw, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export const DashboardPage = () => {
  // Use React Query's parallel queries feature
  const {
    data: resumo,
    isLoading: isLoadingResumo,
    isError: isErrorResumo,
    refetch: refetchResumo,
  } = useQuery({
    queryKey: ["dashboard", "resumo"],
    queryFn: () => dashboardService.getResumo(),
    refetchInterval: 30000, // Refresh every 30s
  });

  const {
    data: chamadosPeriodo,
    isLoading: isLoadingPeriodo,
    refetch: refetchPeriodo,
  } = useQuery({
    queryKey: ["dashboard", "periodo"],
    queryFn: () => dashboardService.getChamadosPorPeriodo("mes"),
  });

  const {
    data: chamadosPrioridade,
    isLoading: isLoadingPrioridade,
    refetch: refetchPrioridade,
  } = useQuery({
    queryKey: ["dashboard", "prioridade"],
    queryFn: () => dashboardService.getChamadosPorPrioridade(),
  });

  const {
    data: tecnicos,
    isLoading: isLoadingTecnicos,
    refetch: refetchTecnicos,
  } = useQuery({
    queryKey: ["dashboard", "tecnicos"],
    queryFn: () => dashboardService.getChamadosPorTecnico(),
  });

  const {
    data: recentesData,
    isLoading: isLoadingRecentes,
    refetch: refetchRecentes,
  } = useQuery({
    queryKey: ["dashboard", "recentes"],
    queryFn: () => chamadosService.getAll({ limit: 5, sortBy: "createdAt", sortOrder: "desc" }),
  });

  const isLoading =
    isLoadingResumo ||
    isLoadingPeriodo ||
    isLoadingPrioridade ||
    isLoadingTecnicos ||
    isLoadingRecentes;

  const handleRefresh = () => {
    refetchResumo();
    refetchPeriodo();
    refetchPrioridade();
    refetchTecnicos();
    refetchRecentes();
  };

  if (isErrorResumo) {
    return (
      <Alert variant="destructive" className="max-w-2xl mt-8">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Erro ao carregar o Dashboard</AlertTitle>
        <AlertDescription className="mt-2 flex flex-col items-start gap-4">
          <p>
            Não foi possível conectar ao servidor de métricas. Verifique se a API backend está em
            execução.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="bg-background text-foreground"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Tentar novamente
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (isLoading || !resumo || !chamadosPeriodo || !chamadosPrioridade || !tecnicos) {
    return <DashboardSkeleton />;
  }

  const recentes = recentesData?.data || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Métricas e acompanhamento em tempo real</p>
        </div>

        <Button variant="outline" size="sm" onClick={handleRefresh} className="shadow-sm">
          <RefreshCw className="mr-2 h-4 w-4" />
          Atualizar Dados
        </Button>
      </div>

      <MetricCards resumo={resumo} />

      <div className="grid gap-4 lg:grid-cols-3">
        <StatusChart data={chamadosPeriodo} />
        <PrioridadeChart data={chamadosPrioridade} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <RecentesTable chamados={recentes} />
        <TecnicosChart data={tecnicos} />
      </div>
    </div>
  );
};

export default DashboardPage;
