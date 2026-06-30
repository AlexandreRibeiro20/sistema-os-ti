import api from "./api";

export type TipoEquipamento =
  | "COMPUTADOR"
  | "NOTEBOOK"
  | "IMPRESSORA"
  | "SWITCH"
  | "ROTEADOR"
  | "NOBREAK"
  | "MONITOR"
  | "TECLADO"
  | "MOUSE"
  | "SERVIDOR"
  | "TELEFONE"
  | "PROJETOR"
  | "OUTRO";

export type StatusEquipamento = "ATIVO" | "INATIVO" | "EM_MANUTENCAO" | "DESCARTADO" | "EMPRESTADO";

export interface Equipamento {
  id: string;
  patrimonio?: string | null;
  serial?: string | null;
  tipo: TipoEquipamento;
  marca: string;
  modelo: string;
  especificacoes?: string | null;
  status: StatusEquipamento;
  dataAquisicao?: string;
  garantiaAte?: string;
  valorAquisicao?: number;
  observacoes?: string | null;
  foto?: string;
  createdAt: string;
  updatedAt: string;
  departamentoId?: string | null;

  // Incluídos via relation
  departamento?: { id: string; nome: string; sigla?: string };
  _count?: { chamados: number };
}

export interface CreateEquipamentoDto {
  patrimonio?: string | null;
  serial?: string | null;
  tipo: TipoEquipamento;
  marca: string;
  modelo: string;
  especificacoes?: string | null;
  status?: StatusEquipamento;
  dataAquisicao?: string;
  garantiaAte?: string;
  valorAquisicao?: number;
  observacoes?: string | null;
  departamentoId?: string | null;
}

export interface FilterEquipamentosDto {
  page?: number;
  limit?: number;
  search?: string;
  tipo?: string;
  status?: string;
  departamentoId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface PaginatedEquipamentos {
  data: Equipamento[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const extract = <T>(response: { data: any }): T => response.data?.data ?? response.data;

const emptyToNull = (value: string | null | undefined) => {
  const normalized = value?.trim();
  return normalized || null;
};

const normalizePayload = (data: Partial<CreateEquipamentoDto>): Partial<CreateEquipamentoDto> => {
  const payload: Partial<CreateEquipamentoDto> = { ...data };
  const fields: Array<keyof CreateEquipamentoDto> = [
    "patrimonio",
    "serial",
    "especificacoes",
    "observacoes",
    "departamentoId",
  ];

  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(data, field)) {
      payload[field] = emptyToNull(data[field] as string | null | undefined) as any;
    }
  }

  return payload;
};

export const equipamentosService = {
  async getAll(filters?: FilterEquipamentosDto): Promise<PaginatedEquipamentos> {
    const response = await api.get("/equipamentos", { params: filters });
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

  async getById(id: string): Promise<Equipamento> {
    const response = await api.get(`/equipamentos/${id}`);
    return extract<Equipamento>(response);
  },

  async create(data: CreateEquipamentoDto): Promise<Equipamento> {
    const response = await api.post("/equipamentos", normalizePayload(data));
    return extract<Equipamento>(response);
  },

  async update(id: string, data: Partial<CreateEquipamentoDto>): Promise<Equipamento> {
    const response = await api.patch(`/equipamentos/${id}`, normalizePayload(data));
    return extract<Equipamento>(response);
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/equipamentos/${id}`);
  },
};
