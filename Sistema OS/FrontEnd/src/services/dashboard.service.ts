import api from "./api";

export interface ResumoDashboard {
  totalChamados: number;
  chamadosAbertos: number;
  chamadosEmAndamento: number;
  chamadosFinalizados: number;
  chamadosCancelados: number;
  chamadosUrgentes: number;
  chamadosHoje: number;
  chamadosSemTecnico: number;
  taxaResolucao: number;
}

export interface ChamadosPorStatus {
  status: string;
  total: number;
}

export interface ChamadosPorPrioridade {
  prioridade: string;
  total: number;
}

export interface ChamadosPorTecnico {
  tecnico: {
    id: string;
    nome: string;
    avatar: string | null;
  };
  total: number;
  abertos: number;
  emAndamento: number;
  finalizados: number;
}

export interface ChamadosPorPeriodo {
  data: string;
  total: number;
  finalizados: number;
}

const extract = <T>(response: { data: any }): T => response.data?.data ?? response.data;

export const dashboardService = {
  async getResumo(): Promise<ResumoDashboard> {
    const response = await api.get("/dashboard/resumo");
    return extract<ResumoDashboard>(response);
  },

  async getChamadosPorStatus(): Promise<ChamadosPorStatus[]> {
    const response = await api.get("/dashboard/chamados-por-status");
    return extract<ChamadosPorStatus[]>(response);
  },

  async getChamadosPorPrioridade(): Promise<ChamadosPorPrioridade[]> {
    const response = await api.get("/dashboard/chamados-por-prioridade");
    return extract<ChamadosPorPrioridade[]>(response);
  },

  async getChamadosPorTecnico(): Promise<ChamadosPorTecnico[]> {
    const response = await api.get("/dashboard/chamados-por-tecnico");
    return extract<ChamadosPorTecnico[]>(response);
  },

  async getChamadosPorPeriodo(
    periodo: "dia" | "semana" | "mes" = "mes",
  ): Promise<ChamadosPorPeriodo[]> {
    const response = await api.get("/dashboard/chamados-por-periodo", { params: { periodo } });
    return extract<ChamadosPorPeriodo[]>(response);
  },

  async getTempoMedioAtendimento(): Promise<{ geral: number; porPrioridade: any }> {
    const response = await api.get("/dashboard/tempo-medio-atendimento");
    return extract<{ geral: number; porPrioridade: any }>(response);
  },

  async getDepartamentosComMaisChamados(): Promise<any[]> {
    const response = await api.get("/dashboard/departamentos-top");
    return extract<any[]>(response);
  },
};
