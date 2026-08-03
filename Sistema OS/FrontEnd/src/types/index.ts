export type Prioridade = "BAIXA" | "MEDIA" | "ALTA" | "URGENTE";
export type StatusChamado =
  | "ABERTO"
  | "EM_ANDAMENTO"
  | "AGUARDANDO_PECA"
  | "AGUARDANDO_USUARIO"
  | "FINALIZADO"
  | "CANCELADO";
export type Categoria =
  | "HARDWARE"
  | "SOFTWARE"
  | "REDE"
  | "IMPRESSORA"
  | "EMAIL"
  | "ACESSO_SISTEMA"
  | "INSTALACAO"
  | "MANUTENCAO_PREVENTIVA"
  | "SEGURANCA"
  | "OUTRO";

export interface Chamado {
  id: string;
  numero: string;
  titulo: string;
  descricao: string;
  prioridade: Prioridade;
  status: StatusChamado;
  categoria: Categoria;
  solucao?: string;
  solicitanteId: string;
  tecnicoId?: string;
  departamentoId?: string;
  equipamentoId?: string;

  // Relations
  solicitante?: { id: string; nome: string };
  tecnico?: { id: string; nome: string };
  departamento?: { id: string; nome: string };
  equipamento?: { id: string; patrimonio: string; tipo: string };

  dataAbertura: string;
  dataConclusao?: string;
  createdAt: string;
  updatedAt: string;
  _count?: { comentarios: number; anexos: number };
}

export interface Anexo {
  id: string;
  nomeOriginal: string;
  nomeArquivo: string;
  mimeType: string;
  tamanho: number;
  url: string;
  chamadoId?: string;
  comentarioId?: string;
  createdAt: string;
}

export type StatusEquipamento = "ativo" | "manutencao" | "inativo";
export type TipoEquipamento = "computador" | "impressora" | "switch" | "nobreak" | "roteador";

export interface Equipamento {
  id: string;
  patrimonio: string;
  nome: string;
  tipo: TipoEquipamento;
  marca: string;
  modelo: string;
  setor: string;
  status: StatusEquipamento;
  dataAquisicao: string;
}

export interface Tecnico {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  online: boolean;
  chamadosAtivos: number;
  avatar?: string;
}

export interface Atividade {
  id: string;
  tipo: "abertura" | "atualizacao" | "fechamento" | "atribuicao";
  mensagem: string;
  usuario: string;
  data: string;
}

export type TipoNotificacao = "INFO" | "SUCESSO" | "AVISO" | "URGENTE" | "SISTEMA";

export interface Notificacao {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: TipoNotificacao;
  lida: boolean;
  lidaEm?: string;
  link?: string;
  createdAt: string;
  userId: string;
  chamadoId?: string;
  chamado?: {
    id: string;
    numero: string;
    titulo: string;
  };
}

export interface PaginatedNotificacoes {
  notificacoes: Notificacao[];
  total: number;
  naoLidas: number;
  page: number;
  limit: number;
}
