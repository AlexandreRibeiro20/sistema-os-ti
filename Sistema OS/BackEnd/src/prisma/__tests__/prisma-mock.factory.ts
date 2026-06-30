export const mockUser = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  nome: 'Administrador',
  email: 'admin@prefeitura.gov.br',
  senha: '$2b$10$mock',
  telefone: '(11) 99999-9999',
  cargo: 'Analista',
  matricula: '001',
  avatar: null,
  isActive: true,
  emailVerified: false,
  lastLoginAt: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  deletedAt: null,
  roleId: 'role-admin',
  departamentoId: 'dept-001',
};

export const mockAdminRole = {
  id: 'role-admin',
  name: 'Administrador',
  slug: 'administrador',
  description: 'Acesso total',
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  permissions: [
    { permission: { id: 'perm-all', slug: 'admin:all', name: 'Acesso total', description: '' } },
  ],
};

export const mockTecnicoRole = {
  id: 'role-tec',
  name: 'Técnico',
  slug: 'tecnico',
  description: 'Acesso técnico',
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  permissions: [
    { permission: { id: 'p1', slug: 'chamados:read', name: '', description: '' } },
    { permission: { id: 'p2', slug: 'chamados:update', name: '', description: '' } },
    { permission: { id: 'p3', slug: 'equipamentos:read', name: '', description: '' } },
  ],
};

export const mockUserRole = {
  id: 'role-user',
  name: 'Usuário',
  slug: 'usuario',
  description: 'Acesso básico',
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  permissions: [
    { permission: { id: 'p1', slug: 'chamados:read', name: '', description: '' } },
    { permission: { id: 'p2', slug: 'chamados:create', name: '', description: '' } },
  ],
};

export const mockGestorRole = {
  id: 'role-gestor',
  name: 'Gestor',
  slug: 'gestor',
  description: 'Acesso gerencial',
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  permissions: [
    { permission: { id: 'p1', slug: 'chamados:read', name: '', description: '' } },
    { permission: { id: 'p2', slug: 'chamados:update', name: '', description: '' } },
    { permission: { id: 'p3', slug: 'users:read', name: '', description: '' } },
    { permission: { id: 'p4', slug: 'relatorios:read', name: '', description: '' } },
    { permission: { id: 'p5', slug: 'dashboard:view', name: '', description: '' } },
  ],
};

export const mockChamado = {
  id: 'chamado-001',
  numero: '2026-00001',
  titulo: 'Computador não liga',
  descricao: 'Após atualização o computador não liga mais',
  status: 'ABERTO' as const,
  prioridade: 'ALTA' as const,
  categoria: 'HARDWARE' as const,
  dataPrazo: null,
  dataInicio: null,
  dataConclusao: null,
  tempoAtendimento: null,
  avaliacaoNota: null,
  avaliacaoComentario: null,
  solicitanteId: mockUser.id,
  tecnicoId: null,
  equipamentoId: null,
  departamentoId: 'dept-001',
  createdAt: new Date('2024-06-01'),
  updatedAt: new Date('2024-06-01'),
  deletedAt: null,
};

export const mockEquipamento = {
  id: 'equip-001',
  patrimonio: 'PAT-001',
  serial: 'SN-001',
  tipo: 'DESKTOP' as const,
  marca: 'Dell',
  modelo: 'Optiplex 3090',
  especificacoes: 'i5, 8GB, SSD 256GB',
  dataAquisicao: new Date('2023-01-15'),
  garantiaAte: new Date('2026-01-15'),
  status: 'ATIVO' as const,
  observacoes: null,
  departamentoId: 'dept-001',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  deletedAt: null,
};

export interface MockPrismaModels {
  user: { [method: string]: jest.Mock };
  chamado: { [method: string]: jest.Mock };
  equipamento: { [method: string]: jest.Mock };
  refreshToken: { [method: string]: jest.Mock };
  passwordReset: { [method: string]: jest.Mock };
  auditLog: { [method: string]: jest.Mock };
  anexo: { [method: string]: jest.Mock };
  historicoChamado: { [method: string]: jest.Mock };
}

export function createMockPrisma() {
  const modelProxy = (methods: string[]) => {
    const obj: any = {};
    for (const m of methods) obj[m] = jest.fn();
    return obj;
  };

  const prisma: any = {
    user: modelProxy([
      'findUnique',
      'findFirst',
      'findMany',
      'create',
      'update',
      'updateMany',
      'count',
    ]),
    chamado: modelProxy(['findUnique', 'findFirst', 'findMany', 'create', 'update', 'count']),
    equipamento: modelProxy(['findFirst', 'findMany', 'create', 'update', 'count']),
    refreshToken: modelProxy([
      'findUnique',
      'findFirst',
      'findMany',
      'create',
      'update',
      'updateMany',
    ]),
    passwordReset: modelProxy(['findUnique', 'create', 'update']),
    auditLog: modelProxy(['create']),
    anexo: modelProxy(['findMany', 'create']),
    historicoChamado: modelProxy(['findMany', 'create', 'createMany']),
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    $executeRawUnsafe: jest.fn(),
  };

  return prisma;
}

export type MockPrisma = ReturnType<typeof createMockPrisma>;
