import api from "./api";
import type { Chamado } from "../types";

// ─── DTOs ────────────────────────────────────────────────────────────────────

export interface CreateChamadoDto {
  titulo: string;
  descricao: string;
  categoria: string;
  prioridade: string;
  equipamentoId?: string;
  departamentoId?: string;
  dataPrazo?: string;
}

export interface UpdateChamadoDto {
  titulo?: string;
  descricao?: string;
  status?: string;
  prioridade?: string;
  tecnicoId?: string;
  solucao?: string;
  dataPrazo?: string;
}

export interface FilterChamadosDto {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  prioridade?: string;
  categoria?: string;
  tecnicoId?: string;
  departamentoId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  dataInicio?: string;
  dataFim?: string;
}

export interface PaginatedChamados {
  data: Chamado[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── Extractor ───────────────────────────────────────────────────────────────

/** Normaliza a resposta da API que pode ter envelope { data: ... } ou ser direta */
const extract = <T>(response: { data: any }): T => response.data?.data ?? response.data;

// ─── Service ─────────────────────────────────────────────────────────────────

export const chamadosService = {
  /** GET /chamados — retorna lista paginada */
  async getAll(filters?: FilterChamadosDto): Promise<PaginatedChamados> {
    const response = await api.get("/chamados", { params: filters });
    const payload = response.data;

    if (payload && payload.success !== undefined) {
      return {
        data: payload.data ?? [],
        total: payload.meta?.total ?? 0,
        page: payload.meta?.page ?? 1,
        limit: payload.meta?.limit ?? 15,
        totalPages: payload.meta?.totalPages ?? 1,
      };
    }

    const dataArray = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload)
        ? payload
        : [];
    return {
      data: dataArray,
      total: payload?.meta?.total ?? dataArray.length,
      page: payload?.meta?.page ?? filters?.page ?? 1,
      limit: payload?.meta?.limit ?? filters?.limit ?? 15,
      totalPages: payload?.meta?.totalPages ?? 1,
    };
  },

  /** GET /chamados/:id */
  async getById(id: string): Promise<Chamado> {
    const response = await api.get(`/chamados/${id}`);
    return extract<Chamado>(response);
  },

  /** POST /chamados */
  async create(data: CreateChamadoDto): Promise<Chamado> {
    const response = await api.post("/chamados", data);
    return extract<Chamado>(response);
  },

  /** PATCH /chamados/:id */
  async update(id: string, data: UpdateChamadoDto): Promise<Chamado> {
    const response = await api.patch(`/chamados/${id}`, data);
    return extract<Chamado>(response);
  },

  /** DELETE /chamados/:id */
  async delete(id: string): Promise<void> {
    await api.delete(`/chamados/${id}`);
  },

  /** PATCH /chamados/:id/atribuir */
  async atribuir(id: string, tecnicoId: string): Promise<Chamado> {
    const response = await api.patch(`/chamados/${id}/atribuir`, { tecnicoId });
    return extract<Chamado>(response);
  },
};
