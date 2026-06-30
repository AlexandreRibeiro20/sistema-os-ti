import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RelatoriosService {
  constructor(private prisma: PrismaService) {}

  async relatorioPorPeriodo(dataInicio: string, dataFim: string) {
    const inicio = new Date(dataInicio);
    const fim = new Date(dataFim + 'T23:59:59');

    const [chamados, porStatus, porPrioridade, porCategoria, tempoMedio] = await Promise.all([
      this.prisma.chamado.count({
        where: { createdAt: { gte: inicio, lte: fim }, deletedAt: null },
      }),
      this.prisma.chamado.groupBy({
        by: ['status'],
        where: { createdAt: { gte: inicio, lte: fim }, deletedAt: null },
        _count: { status: true },
      }),
      this.prisma.chamado.groupBy({
        by: ['prioridade'],
        where: { createdAt: { gte: inicio, lte: fim }, deletedAt: null },
        _count: { prioridade: true },
      }),
      this.prisma.chamado.groupBy({
        by: ['categoria'],
        where: { createdAt: { gte: inicio, lte: fim }, deletedAt: null },
        _count: { categoria: true },
      }),
      this.prisma.chamado.aggregate({
        where: {
          createdAt: { gte: inicio, lte: fim },
          deletedAt: null,
          status: 'FINALIZADO',
          tempoAtendimento: { not: null },
        },
        _avg: { tempoAtendimento: true },
        _count: { tempoAtendimento: true },
      }),
    ]);

    return {
      periodo: { inicio: dataInicio, fim: dataFim },
      resumo: {
        totalChamados: chamados,
        porStatus: porStatus.map((s) => ({ status: s.status, total: s._count.status })),
        porPrioridade: porPrioridade.map((p) => ({
          prioridade: p.prioridade,
          total: p._count.prioridade,
        })),
        porCategoria: porCategoria.map((c) => ({
          categoria: c.categoria,
          total: c._count.categoria,
        })),
        tempoMedioAtendimento: Math.round(tempoMedio._avg.tempoAtendimento || 0),
        chamadosFinalizados: tempoMedio._count.tempoAtendimento,
      },
    };
  }

  async relatorioPorSetor(departamentoId?: string, dataInicio?: string, dataFim?: string) {
    const where: any = { deletedAt: null };
    if (departamentoId) where.departamentoId = departamentoId;
    if (dataInicio) where.createdAt = { ...where.createdAt, gte: new Date(dataInicio) };
    if (dataFim) where.createdAt = { ...where.createdAt, lte: new Date(dataFim + 'T23:59:59') };

    return this.prisma.departamento.findMany({
      where: { deletedAt: null, ...(departamentoId && { id: departamentoId }) },
      select: {
        id: true,
        nome: true,
        sigla: true,
        chamados: {
          where,
          select: {
            id: true,
            numero: true,
            titulo: true,
            status: true,
            prioridade: true,
            categoria: true,
            createdAt: true,
            dataConclusao: true,
            tempoAtendimento: true,
            solicitante: { select: { nome: true } },
            tecnico: { select: { nome: true } },
          },
        },
        _count: { select: { chamados: { where } } },
      },
    });
  }

  async relatorioPorTecnico(tecnicoId?: string, dataInicio?: string, dataFim?: string) {
    const where: any = { deletedAt: null, tecnicoId: { not: null } };
    if (tecnicoId) where.tecnicoId = tecnicoId;
    if (dataInicio) where.createdAt = { ...where.createdAt, gte: new Date(dataInicio) };
    if (dataFim) where.createdAt = { ...where.createdAt, lte: new Date(dataFim + 'T23:59:59') };

    const tecnicos = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        role: { slug: { in: ['tecnico', 'administrador', 'gestor'] } },
        ...(tecnicoId && { id: tecnicoId }),
      },
      select: {
        id: true,
        nome: true,
        cargo: true,
        chamadosAtribuidos: {
          where,
          select: {
            id: true,
            numero: true,
            titulo: true,
            status: true,
            prioridade: true,
            createdAt: true,
            dataConclusao: true,
            tempoAtendimento: true,
            avaliacaoNota: true,
          },
        },
        _count: { select: { chamadosAtribuidos: { where } } },
      },
    });

    return tecnicos.map((t) => {
      const finalizados = t.chamadosAtribuidos.filter((c) => c.status === 'FINALIZADO');
      const tempoMedio = finalizados.length
        ? Math.round(
            finalizados.reduce((acc, c) => acc + (c.tempoAtendimento || 0), 0) / finalizados.length,
          )
        : 0;
      const notaMedia = finalizados.filter((c) => c.avaliacaoNota).length
        ? (
            finalizados.reduce((acc, c) => acc + (c.avaliacaoNota || 0), 0) /
            finalizados.filter((c) => c.avaliacaoNota).length
          ).toFixed(1)
        : null;

      return {
        tecnico: { id: t.id, nome: t.nome, cargo: t.cargo },
        totalAtribuidos: t._count.chamadosAtribuidos,
        finalizados: finalizados.length,
        tempoMedioAtendimento: tempoMedio,
        notaMedia,
        chamados: t.chamadosAtribuidos,
      };
    });
  }

  async listaChamadosDetalhado(dataInicio?: string, dataFim?: string, status?: string) {
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (dataInicio) where.createdAt = { ...where.createdAt, gte: new Date(dataInicio) };
    if (dataFim) where.createdAt = { ...where.createdAt, lte: new Date(dataFim + 'T23:59:59') };

    return this.prisma.chamado.findMany({
      where,
      include: {
        solicitante: { select: { nome: true, email: true, cargo: true } },
        tecnico: { select: { nome: true, email: true } },
        departamento: { select: { nome: true, sigla: true } },
        equipamento: { select: { patrimonio: true, marca: true, modelo: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
