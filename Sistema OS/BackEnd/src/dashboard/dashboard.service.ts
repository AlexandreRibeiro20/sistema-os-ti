import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getResumo(userId: string, userRole: string) {
    const isAdmin = ['administrador', 'gestor'].includes(userRole);
    const isTecnico = userRole === 'tecnico';

    const baseWhere = { deletedAt: null };
    const userFilter = !isAdmin
      ? isTecnico
        ? { tecnicoId: userId }
        : { solicitanteId: userId }
      : {};

    const [
      totalChamados,
      chamadosAbertos,
      chamadosEmAndamento,
      chamadosFinalizados,
      chamadosCancelados,
      chamadosUrgentes,
      chamadosHoje,
    ] = await Promise.all([
      this.prisma.chamado.count({ where: { ...baseWhere, ...userFilter } }),
      this.prisma.chamado.count({ where: { ...baseWhere, ...userFilter, status: 'ABERTO' } }),
      this.prisma.chamado.count({ where: { ...baseWhere, ...userFilter, status: 'EM_ANDAMENTO' } }),
      this.prisma.chamado.count({ where: { ...baseWhere, ...userFilter, status: 'FINALIZADO' } }),
      this.prisma.chamado.count({ where: { ...baseWhere, ...userFilter, status: 'CANCELADO' } }),
      this.prisma.chamado.count({
        where: {
          ...baseWhere,
          ...userFilter,
          prioridade: 'URGENTE',
          status: { notIn: ['FINALIZADO', 'CANCELADO'] },
        },
      }),
      this.prisma.chamado.count({
        where: {
          ...baseWhere,
          ...userFilter,
          createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
    ]);

    const chamadosSemTecnico = isAdmin
      ? await this.prisma.chamado.count({
          where: { ...baseWhere, tecnicoId: null, status: 'ABERTO' },
        })
      : 0;

    const taxaResolucao =
      totalChamados > 0 ? Math.round((chamadosFinalizados / totalChamados) * 100) : 0;

    return {
      totalChamados,
      chamadosAbertos,
      chamadosEmAndamento,
      chamadosFinalizados,
      chamadosCancelados,
      chamadosUrgentes,
      chamadosHoje,
      chamadosSemTecnico,
      taxaResolucao,
    };
  }

  async getChamadosPorStatus() {
    const result = await this.prisma.chamado.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { status: true },
    });

    return result.map((r) => ({ status: r.status, total: r._count.status }));
  }

  async getChamadosPorPrioridade() {
    const result = await this.prisma.chamado.groupBy({
      by: ['prioridade'],
      where: { deletedAt: null },
      _count: { prioridade: true },
    });

    return result.map((r) => ({ prioridade: r.prioridade, total: r._count.prioridade }));
  }

  async getChamadosPorCategoria() {
    const result = await this.prisma.chamado.groupBy({
      by: ['categoria'],
      where: { deletedAt: null },
      _count: { categoria: true },
      orderBy: { _count: { categoria: 'desc' } },
    });

    return result.map((r) => ({ categoria: r.categoria, total: r._count.categoria }));
  }

  async getChamadosPorTecnico() {
    const tecnicos = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        role: { slug: { in: ['tecnico', 'administrador', 'gestor'] } },
      },
      select: {
        id: true,
        nome: true,
        avatar: true,
        _count: {
          select: {
            chamadosAtribuidos: { where: { deletedAt: null } },
          },
        },
      },
    });

    const tecnicoporStatus = await Promise.all(
      tecnicos.map(async (t) => {
        const [abertos, emAndamento, finalizados] = await this.prisma.$transaction([
          this.prisma.chamado.count({
            where: { tecnicoId: t.id, status: 'ABERTO', deletedAt: null },
          }),
          this.prisma.chamado.count({
            where: { tecnicoId: t.id, status: 'EM_ANDAMENTO', deletedAt: null },
          }),
          this.prisma.chamado.count({
            where: { tecnicoId: t.id, status: 'FINALIZADO', deletedAt: null },
          }),
        ]);
        return {
          tecnico: { id: t.id, nome: t.nome, avatar: t.avatar },
          total: t._count.chamadosAtribuidos,
          abertos,
          emAndamento,
          finalizados,
        };
      }),
    );

    return tecnicoporStatus.sort((a, b) => b.total - a.total);
  }

  async getChamadosPorPeriodo(periodo: 'dia' | 'semana' | 'mes' = 'mes') {
    const diasAtras = periodo === 'dia' ? 1 : periodo === 'semana' ? 7 : 30;
    const dataInicio = new Date();
    dataInicio.setDate(dataInicio.getDate() - diasAtras);

    const chamados = await this.prisma.chamado.findMany({
      where: { createdAt: { gte: dataInicio }, deletedAt: null },
      select: { createdAt: true, status: true, prioridade: true },
      orderBy: { createdAt: 'asc' },
    });

    // Agrupa por data
    const agrupado: Record<string, { data: string; total: number; finalizados: number }> = {};
    for (const c of chamados) {
      const data = c.createdAt.toISOString().split('T')[0];
      if (!agrupado[data]) agrupado[data] = { data, total: 0, finalizados: 0 };
      agrupado[data].total++;
      if (c.status === 'FINALIZADO') agrupado[data].finalizados++;
    }

    return Object.values(agrupado);
  }

  async getTempoMedioAtendimento() {
    const chamados = await this.prisma.chamado.findMany({
      where: {
        status: 'FINALIZADO',
        tempoAtendimento: { not: null },
        deletedAt: null,
      },
      select: { tempoAtendimento: true, prioridade: true },
    });

    if (!chamados.length) return { geral: 0, porPrioridade: {} };

    const total = chamados.reduce((acc, c) => acc + (c.tempoAtendimento || 0), 0);
    const geral = Math.round(total / chamados.length);

    const porPrioridade: Record<string, { soma: number; count: number; media: number }> = {};
    for (const c of chamados) {
      if (!porPrioridade[c.prioridade]) {
        porPrioridade[c.prioridade] = { soma: 0, count: 0, media: 0 };
      }
      porPrioridade[c.prioridade].soma += c.tempoAtendimento || 0;
      porPrioridade[c.prioridade].count++;
    }

    for (const p of Object.keys(porPrioridade)) {
      porPrioridade[p].media = Math.round(porPrioridade[p].soma / porPrioridade[p].count);
    }

    return { geral, porPrioridade };
  }

  async getDepartamentosComMaisChamados() {
    return this.prisma.departamento.findMany({
      where: { deletedAt: null, isActive: true },
      select: {
        id: true,
        nome: true,
        sigla: true,
        _count: { select: { chamados: { where: { deletedAt: null } } } },
      },
      orderBy: { chamados: { _count: 'desc' } },
      take: 10,
    });
  }
}
