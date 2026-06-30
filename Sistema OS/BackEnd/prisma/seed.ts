import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...');

  // ─── PERMISSIONS ──────────────────────────────────────────────
  const permissions = [
    // Chamados
    { name: 'Criar Chamado', slug: 'chamados:create', module: 'chamados', action: 'create', description: 'Criar novos chamados' },
    { name: 'Editar Chamado', slug: 'chamados:update', module: 'chamados', action: 'update', description: 'Editar chamados existentes' },
    { name: 'Excluir Chamado', slug: 'chamados:delete', module: 'chamados', action: 'delete', description: 'Excluir chamados' },
    { name: 'Visualizar Chamados', slug: 'chamados:read', module: 'chamados', action: 'read', description: 'Visualizar chamados' },
    { name: 'Atribuir Técnico', slug: 'chamados:assign', module: 'chamados', action: 'assign', description: 'Atribuir técnico ao chamado' },
    { name: 'Fechar Chamado', slug: 'chamados:close', module: 'chamados', action: 'close', description: 'Finalizar/fechar chamados' },
    // Usuários
    { name: 'Gerenciar Usuários', slug: 'users:manage', module: 'users', action: 'manage', description: 'CRUD completo de usuários' },
    { name: 'Visualizar Usuários', slug: 'users:read', module: 'users', action: 'read', description: 'Visualizar lista de usuários' },
    // Equipamentos
    { name: 'Gerenciar Equipamentos', slug: 'equipamentos:manage', module: 'equipamentos', action: 'manage', description: 'CRUD completo de equipamentos' },
    { name: 'Visualizar Equipamentos', slug: 'equipamentos:read', module: 'equipamentos', action: 'read', description: 'Visualizar equipamentos' },
    // Departamentos
    { name: 'Gerenciar Departamentos', slug: 'departamentos:manage', module: 'departamentos', action: 'manage', description: 'CRUD completo de departamentos' },
    { name: 'Visualizar Departamentos', slug: 'departamentos:read', module: 'departamentos', action: 'read', description: 'Visualizar departamentos' },
    // Relatórios
    { name: 'Visualizar Relatórios', slug: 'relatorios:read', module: 'relatorios', action: 'read', description: 'Acessar relatórios gerenciais' },
    { name: 'Exportar Relatórios', slug: 'relatorios:export', module: 'relatorios', action: 'export', description: 'Exportar relatórios' },
    // Dashboard
    { name: 'Visualizar Dashboard', slug: 'dashboard:read', module: 'dashboard', action: 'read', description: 'Acessar dashboard analítico' },
    // Admin
    { name: 'Administração Total', slug: 'admin:all', module: 'admin', action: 'all', description: 'Acesso total ao sistema' },
  ];

  console.log('  → Criando permissões...');
  const createdPermissions: Record<string, any> = {};
  for (const perm of permissions) {
    const created = await prisma.permission.upsert({
      where: { slug: perm.slug },
      update: {},
      create: perm,
    });
    createdPermissions[perm.slug] = created;
  }

  // ─── ROLES ────────────────────────────────────────────────────
  console.log('  → Criando perfis de acesso...');

  const adminRole = await prisma.role.upsert({
    where: { slug: 'administrador' },
    update: {},
    create: {
      name: 'Administrador',
      slug: 'administrador',
      description: 'Acesso total ao sistema',
      isActive: true,
    },
  });

  const gestorRole = await prisma.role.upsert({
    where: { slug: 'gestor' },
    update: {},
    create: {
      name: 'Gestor',
      slug: 'gestor',
      description: 'Gestão de chamados e relatórios',
      isActive: true,
    },
  });

  const tecnicoRole = await prisma.role.upsert({
    where: { slug: 'tecnico' },
    update: {},
    create: {
      name: 'Técnico',
      slug: 'tecnico',
      description: 'Atendimento de chamados técnicos',
      isActive: true,
    },
  });

  const usuarioRole = await prisma.role.upsert({
    where: { slug: 'usuario' },
    update: {},
    create: {
      name: 'Usuário',
      slug: 'usuario',
      description: 'Usuário comum - abre chamados',
      isActive: true,
    },
  });

  // Permissões por role
  const rolePermissions = {
    [adminRole.id]: Object.keys(createdPermissions),
    [gestorRole.id]: [
      'chamados:create', 'chamados:update', 'chamados:read', 'chamados:assign', 'chamados:close',
      'users:read', 'equipamentos:manage', 'equipamentos:read',
      'departamentos:read', 'relatorios:read', 'relatorios:export', 'dashboard:read',
    ],
    [tecnicoRole.id]: [
      'chamados:create', 'chamados:update', 'chamados:read', 'chamados:close',
      'equipamentos:read', 'departamentos:read', 'dashboard:read',
    ],
    [usuarioRole.id]: [
      'chamados:create', 'chamados:read',
      'equipamentos:read', 'departamentos:read',
    ],
  };

  console.log('  → Associando permissões aos perfis...');
  for (const [roleId, permSlugs] of Object.entries(rolePermissions)) {
    await prisma.rolePermission.deleteMany({ where: { roleId } });
    for (const slug of permSlugs) {
      if (createdPermissions[slug]) {
        await prisma.rolePermission.create({
          data: { roleId, permissionId: createdPermissions[slug].id },
        });
      }
    }
  }

  // ─── DEPARTAMENTOS ────────────────────────────────────────────
  console.log('  → Criando departamentos...');
  const departamentos = [
    { nome: 'Tecnologia da Informação', sigla: 'TI', descricao: 'Setor responsável pela infraestrutura de TI', responsavel: 'Chefe de TI' },
    { nome: 'Secretaria de Administração', sigla: 'SEAD', descricao: 'Administração geral da prefeitura', responsavel: 'Secretário de Administração' },
    { nome: 'Secretaria de Educação', sigla: 'SEMED', descricao: 'Gestão da educação municipal', responsavel: 'Secretário de Educação' },
    { nome: 'Secretaria de Saúde', sigla: 'SEMUS', descricao: 'Gestão da saúde municipal', responsavel: 'Secretário de Saúde' },
    { nome: 'Secretaria de Obras', sigla: 'SEOB', descricao: 'Infraestrutura e obras municipais', responsavel: 'Secretário de Obras' },
    { nome: 'Secretaria de Finanças', sigla: 'SEFIN', descricao: 'Gestão financeira e tributária', responsavel: 'Secretário de Finanças' },
    { nome: 'Gabinete do Prefeito', sigla: 'GAB', descricao: 'Gabinete do Prefeito Municipal', responsavel: 'Chefe de Gabinete' },
    { nome: 'Procuradoria Municipal', sigla: 'PGM', descricao: 'Assessoria jurídica municipal', responsavel: 'Procurador Geral' },
    { nome: 'Controladoria Geral', sigla: 'CGM', descricao: 'Controle interno e auditoria', responsavel: 'Controlador Geral' },
    { nome: 'Secretaria de Assistência Social', sigla: 'SEAS', descricao: 'Assistência e proteção social', responsavel: 'Secretário de Assistência Social' },
  ];

  const departamentosCreated: Record<string, any> = {};
  for (const dep of departamentos) {
    const created = await prisma.departamento.upsert({
      where: { sigla: dep.sigla },
      update: {},
      create: dep,
    });
    departamentosCreated[dep.sigla] = created;
  }

  // ─── ADMIN USER ───────────────────────────────────────────────
  console.log('  → Criando usuário administrador...');
  const hashedPassword = await bcrypt.hash(
    process.env.ADMIN_PASSWORD || 'Admin@123456',
    10,
  );

  await prisma.user.upsert({
    where: { email: process.env.ADMIN_EMAIL || 'admin@prefeitura.gov.br' },
    update: { senha: hashedPassword },
    create: {
      nome: process.env.ADMIN_NAME || 'Administrador do Sistema',
      email: process.env.ADMIN_EMAIL || 'admin@prefeitura.gov.br',
      senha: hashedPassword,
      cargo: 'Administrador de TI',
      matricula: '000001',
      roleId: adminRole.id,
      departamentoId: departamentosCreated['TI'].id,
      isActive: true,
      emailVerified: true,
    },
  });

  // Técnico de exemplo
  const techHash = await bcrypt.hash('Tecnico@123', 10);
  await prisma.user.upsert({
    where: { email: 'tecnico@prefeitura.gov.br' },
    update: { senha: techHash },
    create: {
      nome: 'Técnico de TI',
      email: 'tecnico@prefeitura.gov.br',
      senha: techHash,
      cargo: 'Técnico em Informática',
      matricula: '000002',
      roleId: tecnicoRole.id,
      departamentoId: departamentosCreated['TI'].id,
      isActive: true,
      emailVerified: true,
    },
  });

  // Usuário comum de exemplo
  const userHash = await bcrypt.hash('Usuario@123', 10);
  await prisma.user.upsert({
    where: { email: 'usuario@prefeitura.gov.br' },
    update: { senha: userHash },
    create: {
      nome: 'Usuário Padrão',
      email: 'usuario@prefeitura.gov.br',
      senha: userHash,
      cargo: 'Servidor Público',
      matricula: '000003',
      roleId: usuarioRole.id,
      departamentoId: departamentosCreated['SEAD'].id,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log('✅ Seed concluído com sucesso!');
  console.log('');
  console.log('📋 Credenciais de acesso:');
  console.log('  Admin:   admin@prefeitura.gov.br  | Admin@123456');
  console.log('  Técnico: tecnico@prefeitura.gov.br | Tecnico@123');
  console.log('  Usuário: usuario@prefeitura.gov.br | Usuario@123');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
