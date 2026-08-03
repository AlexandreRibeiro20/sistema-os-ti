import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateChamadoDto } from './dto/create-chamado.dto';
import { UpdateChamadoDto } from './dto/update-chamado.dto';
import { FilterChamadosDto } from './dto/filter-chamados.dto';
import { paginate } from '../common/dto/pagination.dto';

const CHAMADO_INCLUDE = {
  solicitante: { select: { id: true, nome: true, email: true, cargo: true, avatar: true } },
  tecnico: { select: { id: true, nome: true, email: true, cargo: true, avatar: true } },
  departamento: { select: { id: true, nome: true, sigla: true } },
  equipamento: { select: { id: true, patrimonio: true, marca: true, modelo: true, tipo: true } },
  _count: { select: { comentarios: true, anexos: true } },
};

const CHAMADO_DETAIL_INCLUDE = {
  ...CHAMADO_INCLUDE,
  comentarios: {
    where: { deletedAt: null },
    include: {
      autor: {
        select: {
          id: true,
          nome: true,
          cargo: true,
          avatar: true,
          role: { select: { slug: true } },
        },
      },
      anexos: true,
    },
    orderBy: { createdAt: 'asc' as const },
  },
  anexos: true,
  historico: {
    orderBy: { createdAt: 'desc' as const },
    take: 50,
  },
};

@Injectable()
export class ChamadosService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateChamadoDto, solicitanteId: string) {
    const numero = await this.gerarNumeroOS();

    const chamado = await this.prisma.chamado.create({
      data: {
        numero,
        titulo: dto.titulo,
        descricao: dto.descricao,
        prioridade: dto.prioridade as any,
        categoria: dto.categoria as any,
        equipamentoId: dto.equipamentoId,
        departamentoId: dto.departamentoId,
        dataPrazo: dto.dataPrazo ? new Date(dto.dataPrazo) : undefined,
        solicitanteId,
        status: 'ABERTO',
      },
      include: CHAMADO_INCLUDE,
    });

    // Se houver anexos, cria-os vinculados ao chamado
    if (dto.anexos && dto.anexos.length > 0) {
      await Promise.all(
        dto.anexos.map((anexo) =>
          this.prisma.anexo.create({
            data: {
              nomeOriginal: anexo.nomeOriginal || anexo.filename,
              nomeArquivo: anexo.filename,
              mimeType: anexo.mimeType || 'application/octet-stream',
              tamanho: anexo.tamanho || 0,
              caminho: `uploads/chamados/${anexo.filename}`,
              chamadoId: chamado.id,
              usuarioId: solicitanteId,
            },
          }),
        ),
      );
    }

    // Histórico automático
    await this.registrarHistorico(chamado.id, null, 'CRIACAO', `Chamado #${numero} criado`);

    // Notificação para o solicitante
    await this.prisma.notificacao.create({
      data: {
        userId: solicitanteId,
        titulo: 'Chamado Criado',
        mensagem: `Seu chamado #${numero} (${chamado.titulo}) foi aberto com sucesso.`,
        tipo: 'SUCESSO',
        link: `/chamados?id=${chamado.id}`,
        chamadoId: chamado.id,
      },
    }).catch((err) => console.error('Erro ao criar notificação de chamado criado:', err));

    // Notificar técnicos, gestores e administradores sobre o novo chamado
    try {
      const staff = await this.prisma.user.findMany({
        where: {
          isActive: true,
          id: { not: solicitanteId },
          role: { slug: { in: ['administrador', 'tecnico', 'gestor'] } },
        },
        select: { id: true },
      });

      const prioridadeLabel: Record<string, string> = {
        CRITICA: '🔴 CRÍTICA',
        ALTA: '🟠 Alta',
        MEDIA: '🟡 Média',
        BAIXA: '🟢 Baixa',
      };

      await Promise.all(
        staff.map((s) =>
          this.notificationsService.create({
            userId: s.id,
            titulo: `📋 Novo Chamado Aberto — ${prioridadeLabel[chamado.prioridade] || chamado.prioridade}`,
            mensagem: `#${numero}: "${chamado.titulo}" — ${(chamado as any).departamento?.nome || 'Sem setor'}.`,
            tipo: 'INFO',
            link: `/chamados?id=${chamado.id}`,
            chamadoId: chamado.id,
          }),
        ),
      );
    } catch (err) {
      console.error('Erro ao notificar equipe sobre novo chamado:', err);
    }

    return chamado;
  }

  async findAll(filters: FilterChamadosDto, userId: string, userRole: string) {
    const {
      page = 1,
      limit = 15,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      status,
      prioridade,
      categoria,
      tecnicoId,
      solicitanteId,
      departamentoId,
      dataInicio,
      dataFim,
    } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      ...(status && { status }),
      ...(prioridade && { prioridade }),
      ...(categoria && { categoria }),
      ...(tecnicoId && { tecnicoId }),
      ...(departamentoId && { departamentoId }),
    };

    // Usuário comum só vê seus próprios chamados
    if (userRole === 'usuario') {
      where.solicitanteId = userId;
    } else if (solicitanteId) {
      where.solicitanteId = solicitanteId;
    }

    // Filtro técnico vê apenas seus chamados atribuídos + abertos
    if (userRole === 'tecnico') {
      where.OR = [{ tecnicoId: userId }, { tecnicoId: null, status: 'ABERTO' }];
    }

    // Filtro por data
    if (dataInicio || dataFim) {
      where.createdAt = {
        ...(dataInicio && { gte: new Date(dataInicio) }),
        ...(dataFim && { lte: new Date(dataFim + 'T23:59:59') }),
      };
    }

    if (search) {
      where.OR = [
        ...(where.OR || []),
        { numero: { contains: search } },
        { titulo: { contains: search } },
        { descricao: { contains: search } },
      ];
    }

    const [chamados, total] = await this.prisma.$transaction([
      this.prisma.chamado.findMany({
        where,
        include: CHAMADO_INCLUDE,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.chamado.count({ where }),
    ]);

    return paginate(chamados, total, page, limit);
  }

  async findOne(id: string, userId: string, userRole: string) {
    const chamado = await this.prisma.chamado.findFirst({
      where: { id, deletedAt: null },
      include: CHAMADO_DETAIL_INCLUDE,
    });

    if (!chamado) throw new NotFoundException('Chamado não encontrado');

    // Usuário comum só acessa seus chamados
    if (userRole === 'usuario' && chamado.solicitanteId !== userId) {
      throw new ForbiddenException('Acesso negado a este chamado');
    }

    return chamado;
  }

  async update(id: string, dto: UpdateChamadoDto, userId: string, userRole: string) {
    const chamado = await this.prisma.chamado.findFirst({
      where: { id, deletedAt: null },
    });
    if (!chamado) throw new NotFoundException('Chamado não encontrado');

    // Usuário comum não pode editar diretamente (só técnico/admin/gestor)
    if (userRole === 'usuario') {
      throw new ForbiddenException('Você não tem permissão para editar chamados');
    }

    // Não pode editar chamado finalizado/cancelado sem ser admin
    if (
      ['FINALIZADO', 'CANCELADO'].includes(chamado.status) &&
      !['administrador', 'gestor'].includes(userRole)
    ) {
      throw new BadRequestException('Este chamado já foi encerrado');
    }

    // Registra mudanças no histórico
    const historico: any[] = [];

    if (dto.status && dto.status !== chamado.status) {
      historico.push({
        chamadoId: id,
        usuarioId: userId,
        acao: 'STATUS_ALTERADO',
        descricao: `Status alterado: ${chamado.status} → ${dto.status}`,
        campoAlterado: 'status',
        valorAnterior: chamado.status,
        valorNovo: dto.status,
      });
    }

    if (dto.tecnicoId && dto.tecnicoId !== chamado.tecnicoId) {
      historico.push({
        chamadoId: id,
        usuarioId: userId,
        acao: 'TECNICO_ATRIBUIDO',
        descricao: `Técnico atribuído ao chamado`,
        campoAlterado: 'tecnicoId',
        valorAnterior: chamado.tecnicoId,
        valorNovo: dto.tecnicoId,
      });
    }

    if (dto.prioridade && dto.prioridade !== chamado.prioridade) {
      historico.push({
        chamadoId: id,
        usuarioId: userId,
        acao: 'PRIORIDADE_ALTERADA',
        descricao: `Prioridade alterada: ${chamado.prioridade} → ${dto.prioridade}`,
        campoAlterado: 'prioridade',
        valorAnterior: chamado.prioridade,
        valorNovo: dto.prioridade,
      });
    }

    // Datas automáticas
    const { anexos, ...restDto } = dto;
    const updateData: any = {
      ...restDto,
      ...(dto.dataPrazo && { dataPrazo: new Date(dto.dataPrazo) }),
    };

    if (dto.status === 'EM_ANDAMENTO' && !chamado.dataInicio) {
      updateData.dataInicio = new Date();
    }
    if (dto.status && ['FINALIZADO', 'CANCELADO'].includes(dto.status)) {
      updateData.dataConclusao = new Date();
      if (chamado.dataInicio) {
        const ms = new Date().getTime() - new Date(chamado.dataInicio).getTime();
        updateData.tempoAtendimento = Math.floor(ms / 1000 / 60); // em minutos
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const chamadoUpdated = await tx.chamado.update({
        where: { id },
        data: updateData,
        include: CHAMADO_INCLUDE,
      });

      if (anexos && anexos.length > 0) {
        await Promise.all(
          anexos.map((anexo) =>
            tx.anexo.create({
              data: {
                nomeOriginal: anexo.nomeOriginal || anexo.filename,
                nomeArquivo: anexo.filename,
                mimeType: anexo.mimeType || 'application/octet-stream',
                tamanho: anexo.tamanho || 0,
                caminho: `uploads/chamados/${anexo.filename}`,
                chamadoId: id,
                usuarioId: userId,
              },
            }),
          ),
        );
      }

      if (historico.length > 0) {
        await tx.historicoChamado.createMany({ data: historico });
      }

      return chamadoUpdated;
    });

    // Enviar notificações correspondentes
    if (dto.status && dto.status !== chamado.status) {
      await this.prisma.notificacao.create({
        data: {
          userId: chamado.solicitanteId,
          titulo: 'Atualização de Status',
          mensagem: `O status do chamado #${chamado.numero} foi alterado para ${dto.status}.`,
          tipo: 'INFO',
          link: `/chamados?id=${chamado.id}`,
          chamadoId: chamado.id,
        },
      }).catch((err) => console.error('Erro ao enviar notificação de status:', err));
    }

    if (dto.tecnicoId && dto.tecnicoId !== chamado.tecnicoId) {
      const tecnico = await this.prisma.user.findUnique({ where: { id: dto.tecnicoId } });
      if (tecnico) {
        await this.prisma.notificacao.create({
          data: {
            userId: chamado.solicitanteId,
            titulo: 'Técnico Atribuído',
            mensagem: `O técnico ${tecnico.nome} foi atribuído ao seu chamado #${chamado.numero}.`,
            tipo: 'INFO',
            link: `/chamados?id=${chamado.id}`,
            chamadoId: chamado.id,
          },
        }).catch((err) => console.error('Erro ao notificar solicitante sobre técnico:', err));

        await this.prisma.notificacao.create({
          data: {
            userId: dto.tecnicoId,
            titulo: 'Novo Chamado Designado',
            mensagem: `Você foi designado para o chamado #${chamado.numero}.`,
            tipo: 'AVISO',
            link: `/chamados?id=${chamado.id}`,
            chamadoId: chamado.id,
          },
        }).catch((err) => console.error('Erro ao notificar técnico:', err));
      }
    }

    return updated;
  }

  async atribuirTecnico(id: string, tecnicoId: string, userId: string) {
    const chamado = await this.prisma.chamado.findFirst({
      where: { id, deletedAt: null },
    });
    if (!chamado) throw new NotFoundException('Chamado não encontrado');

    // Verifica se o técnico existe e está ativo
    const tecnico = await this.prisma.user.findFirst({
      where: { id: tecnicoId, isActive: true, deletedAt: null },
    });
    if (!tecnico) throw new NotFoundException('Técnico não encontrado ou inativo');

    return this.update(id, { tecnicoId, status: 'EM_ANDAMENTO' as any }, userId, 'administrador');
  }

  async avaliar(id: string, nota: number, comentario: string, userId: string) {
    const chamado = await this.prisma.chamado.findFirst({
      where: { id, solicitanteId: userId, status: 'FINALIZADO', deletedAt: null },
    });
    if (!chamado) {
      throw new NotFoundException('Chamado não encontrado, não finalizado ou não é seu chamado');
    }
    if (nota < 1 || nota > 5) {
      throw new BadRequestException('Nota deve ser entre 1 e 5');
    }

    return this.prisma.chamado.update({
      where: { id },
      data: { avaliacaoNota: nota, avaliacaoComentario: comentario },
    });
  }

  async remove(id: string, userId: string, userRole: string) {
    const chamado = await this.prisma.chamado.findFirst({
      where: { id, deletedAt: null },
    });
    if (!chamado) throw new NotFoundException('Chamado não encontrado');

    if (!['administrador', 'gestor'].includes(userRole)) {
      throw new ForbiddenException('Apenas administradores podem excluir chamados');
    }

    await this.prisma.chamado.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: `Chamado #${chamado.numero} removido com sucesso` };
  }

  async getHistorico(id: string) {
    const chamado = await this.prisma.chamado.findFirst({
      where: { id, deletedAt: null },
    });
    if (!chamado) throw new NotFoundException('Chamado não encontrado');

    return this.prisma.historicoChamado.findMany({
      where: { chamadoId: id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAnexos(chamadoId: string) {
    const chamado = await this.prisma.chamado.findUnique({ where: { id: chamadoId } });
    if (!chamado) throw new NotFoundException('Chamado não encontrado');

    const anexos = await this.prisma.anexo.findMany({
      where: { chamadoId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        nomeOriginal: true,
        nomeArquivo: true,
        mimeType: true,
        tamanho: true,
        caminho: true,
        createdAt: true,
        usuario: {
          select: {
            id: true,
            nome: true,
            avatar: true,
          },
        },
      },
    });

    return anexos.map((a) => ({
      id: a.id,
      filename: a.nomeOriginal,
      url: `/uploads/chamados/${a.nomeArquivo}`,
      size: a.tamanho,
      mimeType: a.mimeType,
      createdAt: a.createdAt,
      uploadedBy: a.usuario
        ? {
            id: a.usuario.id,
            nome: a.usuario.nome,
            avatar: a.usuario.avatar,
          }
        : null,
    }));
  }

  // ─── PRIVADOS ───────────────────────────────────────────────

  private async gerarNumeroOS(): Promise<string> {
    const ano = new Date().getFullYear();
    const count = await this.prisma.chamado.count({
      where: { numero: { startsWith: `${ano}-` } },
    });
    const seq = String(count + 1).padStart(5, '0');
    return `${ano}-${seq}`;
  }

  private async registrarHistorico(
    chamadoId: string,
    usuarioId: string | null,
    acao: string,
    descricao: string,
  ) {
    await this.prisma.historicoChamado.create({
      data: { chamadoId, usuarioId, acao, descricao },
    });
  }
}
