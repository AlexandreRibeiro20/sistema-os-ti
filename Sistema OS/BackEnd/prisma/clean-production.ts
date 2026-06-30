import { PrismaClient } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@prefeitura.gov.br';
const CONFIRMATION_TEXT = 'LIMPAR AMBIENTE';
const backendRoot = path.resolve(__dirname, '..');
const uploadsRoot = path.join(backendRoot, 'uploads');
const logsRoot = path.join(backendRoot, 'logs');

type Counts = {
  users: number;
  chamados: number;
  comentarios: number;
  historicos: number;
  notificacoes: number;
  equipamentos: number;
  anexos: number;
  auditLogs: number;
  refreshTokens: number;
  passwordResets: number;
  roles: number;
  permissions: number;
  departamentos: number;
};

type FileReport = {
  uploads: number;
  logs: number;
  tempFiles: number;
};

async function countFilesInDirectory(directory: string): Promise<number> {
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    let total = 0;

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        total += await countFilesInDirectory(fullPath);
      } else {
        total += 1;
      }
    }

    return total;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return 0;
    }

    throw error;
  }
}

async function removeFilesInDirectory(directory: string): Promise<number> {
  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    let removed = 0;

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        removed += await removeFilesInDirectory(fullPath);
        continue;
      }

      await fs.unlink(fullPath);
      removed += 1;
    }

    return removed;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return 0;
    }

    throw error;
  }
}

async function listTempFiles(directory: string): Promise<string[]> {
  const tempFileNames = new Set(['backend.log', 'backend-err.log']);
  const tempExtensions = new Set(['.tmp', '.temp']);

  try {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    const files: string[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) {
        continue;
      }

      const extension = path.extname(entry.name).toLowerCase();
      if (tempFileNames.has(entry.name) || tempExtensions.has(extension)) {
        files.push(path.join(directory, entry.name));
      }
    }

    return files;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

async function removeFiles(files: string[]): Promise<number> {
  let removed = 0;

  for (const file of files) {
    try {
      await fs.unlink(file);
      removed += 1;
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  return removed;
}

async function getCounts(adminId: string): Promise<Counts> {
  const [
    users,
    chamados,
    comentarios,
    historicos,
    notificacoes,
    equipamentos,
    anexos,
    auditLogs,
    refreshTokens,
    passwordResets,
    roles,
    permissions,
    departamentos,
  ] = await Promise.all([
    prisma.user.count({ where: { id: { not: adminId } } }),
    prisma.chamado.count(),
    prisma.comentario.count(),
    prisma.historicoChamado.count(),
    prisma.notificacao.count(),
    prisma.equipamento.count(),
    prisma.anexo.count(),
    prisma.auditLog.count(),
    prisma.refreshToken.count(),
    prisma.passwordReset.count(),
    prisma.role.count(),
    prisma.permission.count(),
    prisma.departamento.count(),
  ]);

  return {
    users,
    chamados,
    comentarios,
    historicos,
    notificacoes,
    equipamentos,
    anexos,
    auditLogs,
    refreshTokens,
    passwordResets,
    roles,
    permissions,
    departamentos,
  };
}

async function getFileReport(): Promise<FileReport> {
  const tempFiles = await listTempFiles(backendRoot);

  const [attachments, chamados, equipamentos, logs] = await Promise.all([
    countFilesInDirectory(path.join(uploadsRoot, 'attachments')),
    countFilesInDirectory(path.join(uploadsRoot, 'chamados')),
    countFilesInDirectory(path.join(uploadsRoot, 'equipamentos')),
    countFilesInDirectory(logsRoot),
  ]);

  return {
    uploads: attachments + chamados + equipamentos,
    logs,
    tempFiles: tempFiles.length,
  };
}

function printDryRun(counts: Counts, files: FileReport): void {
  console.log('');
  console.log('=== DRY RUN - LIMPEZA CONTROLADA ===');
  console.log('');
  console.log('Serao removidos:');
  console.log(`Usuarios: ${counts.users}`);
  console.log(`Chamados: ${counts.chamados}`);
  console.log(`Comentarios: ${counts.comentarios}`);
  console.log(`Historicos: ${counts.historicos}`);
  console.log(`Notificacoes: ${counts.notificacoes}`);
  console.log(`Equipamentos: ${counts.equipamentos}`);
  console.log(`Anexos: ${counts.anexos}`);
  console.log(`Uploads: ${files.uploads}`);
  console.log(`Logs desenvolvimento: ${counts.auditLogs}`);
  console.log(`Arquivos de log: ${files.logs}`);
  console.log(`Arquivos temporarios: ${files.tempFiles}`);
  console.log(`Tokens e sessoes: ${counts.refreshTokens}`);
  console.log(`Tokens de reset de senha: ${counts.passwordResets}`);
  console.log('');
  console.log('Serao preservados:');
  console.log('Usuarios mantidos: 1');
  console.log(`Roles: ${counts.roles}`);
  console.log(`Permissions: ${counts.permissions}`);
  console.log(`Departamentos: ${counts.departamentos}`);
  console.log('Migrations, schema.prisma, RBAC e configuracoes do sistema');
  console.log('');
}

async function askForConfirmation(): Promise<void> {
  const rl = readline.createInterface({ input, output });

  try {
    const answer = await rl.question(
      `Digite "${CONFIRMATION_TEXT}" para executar a limpeza: `,
    );

    if (answer.trim() !== CONFIRMATION_TEXT) {
      throw new Error('Confirmacao invalida. Limpeza abortada.');
    }
  } finally {
    rl.close();
  }
}

async function cleanupDatabase(adminId: string) {
  return prisma.$transaction(async (tx) => {
    const deletedAnexos = await tx.anexo.deleteMany();
    const deletedNotifications = await tx.notificacao.deleteMany();
    const deletedHistory = await tx.historicoChamado.deleteMany();
    const deletedComments = await tx.comentario.deleteMany();
    const deletedChamados = await tx.chamado.deleteMany();
    const deletedEquipamentos = await tx.equipamento.deleteMany();
    const deletedAuditLogs = await tx.auditLog.deleteMany();
    const deletedRefreshTokens = await tx.refreshToken.deleteMany();
    const deletedPasswordResets = await tx.passwordReset.deleteMany();
    const deletedUsers = await tx.user.deleteMany({
      where: { id: { not: adminId } },
    });

    return {
      users: deletedUsers.count,
      chamados: deletedChamados.count,
      comentarios: deletedComments.count,
      historicos: deletedHistory.count,
      notificacoes: deletedNotifications.count,
      equipamentos: deletedEquipamentos.count,
      anexos: deletedAnexos.count,
      auditLogs: deletedAuditLogs.count,
      refreshTokens: deletedRefreshTokens.count,
      passwordResets: deletedPasswordResets.count,
    };
  });
}

async function cleanupFiles(): Promise<FileReport> {
  const tempFiles = await listTempFiles(backendRoot);

  const [attachments, chamados, equipamentos, logs, removedTempFiles] =
    await Promise.all([
      removeFilesInDirectory(path.join(uploadsRoot, 'attachments')),
      removeFilesInDirectory(path.join(uploadsRoot, 'chamados')),
      removeFilesInDirectory(path.join(uploadsRoot, 'equipamentos')),
      removeFilesInDirectory(logsRoot),
      removeFiles(tempFiles),
    ]);

  return {
    uploads: attachments + chamados + equipamentos,
    logs,
    tempFiles: removedTempFiles,
  };
}

async function validateFinalState(adminId: string) {
  const [users, adminUsers, roles, permissions, departamentos] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { id: adminId } }),
      prisma.role.count(),
      prisma.permission.count(),
      prisma.departamento.count(),
    ]);

  if (users !== 1 || adminUsers !== 1) {
    throw new Error('Validacao falhou: deve permanecer somente o ADMIN.');
  }

  return {
    users,
    adminUsers,
    roles,
    permissions,
    departamentos,
  };
}

async function main() {
  console.log('Verificando acesso ao banco...');
  await prisma.$queryRaw`SELECT 1`;

  const admin = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL },
    select: { id: true, email: true, nome: true },
  });

  if (!admin) {
    throw new Error(
      `ADMIN nao encontrado (${ADMIN_EMAIL}). Limpeza abortada por seguranca.`,
    );
  }

  const [countsBefore, filesBefore] = await Promise.all([
    getCounts(admin.id),
    getFileReport(),
  ]);

  printDryRun(countsBefore, filesBefore);
  await askForConfirmation();

  console.log('');
  console.log('Executando limpeza...');
  const [databaseReport, fileReport] = await Promise.all([
    cleanupDatabase(admin.id),
    cleanupFiles(),
  ]);

  const validation = await validateFinalState(admin.id);

  console.log('');
  console.log('=== RELATORIO FINAL ===');
  console.log(`Usuarios removidos: ${databaseReport.users}`);
  console.log(`Usuarios mantidos: ${validation.users}`);
  console.log(`Chamados removidos: ${databaseReport.chamados}`);
  console.log(`Comentarios removidos: ${databaseReport.comentarios}`);
  console.log(`Historicos removidos: ${databaseReport.historicos}`);
  console.log(`Notificacoes removidas: ${databaseReport.notificacoes}`);
  console.log(`Equipamentos removidos: ${databaseReport.equipamentos}`);
  console.log(`Anexos removidos: ${databaseReport.anexos}`);
  console.log(`Uploads removidos: ${fileReport.uploads}`);
  console.log(`Logs desenvolvimento removidos: ${databaseReport.auditLogs}`);
  console.log(`Arquivos de log removidos: ${fileReport.logs}`);
  console.log(`Arquivos temporarios removidos: ${fileReport.tempFiles}`);
  console.log(`Tokens e sessoes removidos: ${databaseReport.refreshTokens}`);
  console.log(
    `Tokens de reset de senha removidos: ${databaseReport.passwordResets}`,
  );
  console.log('');
  console.log('Preservado:');
  console.log(`ADMIN: ${admin.email}`);
  console.log(`Roles: ${validation.roles}`);
  console.log(`Permissions: ${validation.permissions}`);
  console.log(`Departamentos: ${validation.departamentos}`);
  console.log('');
  console.log('Status final: AMBIENTE LIMPO');
}

main()
  .catch((error) => {
    console.error('');
    console.error('Limpeza abortada:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
