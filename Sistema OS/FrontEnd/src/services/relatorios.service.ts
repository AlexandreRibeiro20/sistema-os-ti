import api from "./api";

export interface RelatorioPeriodoResponse {
  totalAbertos: number;
  totalFinalizados: number;
  // Outros campos de KPIs que o backend retorne
}

export interface RelatorioSetorResponse {
  departamentoId: string;
  departamentoNome: string;
  departamentoSigla?: string;
  totalChamados: number;
  finalizados: number;
}

export interface RelatorioTecnicoResponse {
  tecnicoId: string;
  tecnicoNome: string;
  totalChamados: number;
  finalizados: number;
  tempoMedioResolucaoMinutos: number;
}

const extract = <T>(response: { data: any }): T => response.data?.data ?? response.data;

export const relatoriosService = {
  async getRelatorioPorPeriodo(dataInicio: string, dataFim: string): Promise<any> {
    const response = await api.get("/relatorios/por-periodo", {
      params: { dataInicio, dataFim },
    });
    return extract<any>(response);
  },

  async getRelatorioPorSetor(params: {
    departamentoId?: string;
    dataInicio?: string;
    dataFim?: string;
  }): Promise<any> {
    const response = await api.get("/relatorios/por-setor", { params });
    return extract<any>(response);
  },

  async getRelatorioPorTecnico(params: {
    tecnicoId?: string;
    dataInicio?: string;
    dataFim?: string;
  }): Promise<any> {
    const response = await api.get("/relatorios/por-tecnico", { params });
    return extract<any>(response);
  },

  async getListaChamadosDetalhada(params: {
    dataInicio?: string;
    dataFim?: string;
    status?: string;
  }): Promise<any> {
    const response = await api.get("/relatorios/chamados", { params });
    return extract<any>(response);
  },
};
