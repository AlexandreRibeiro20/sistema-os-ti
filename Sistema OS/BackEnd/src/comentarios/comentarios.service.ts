import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateComentarioDto } from './dto/create-comentario.dto';

@Injectable()
export class ComentariosService {
  constructor(private prisma: PrismaService) {}

  async create(chamadoId: string, dto: CreateComentarioDto, autorId: string) {
    const chamado = await this.prisma.chamado.findFirst({
      where: { id: chamadoId, deletedAt: null },
    });
    if (!chamado) throw new NotFoundException('Chamado não encontrado');

    const comentario = await this.prisma.comentario.create({
      data: { mensagem: dto.mensagem, interno: dto.interno || false, chamadoId, autorId },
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
    });

    // Histórico automático
    await this.prisma.historicoChamado.create({
      data: {
        chamadoId,
        usuarioId: autorId,
        acao: dto.interno ? 'COMENTARIO_INTERNO' : 'COMENTARIO_ADICIONADO',
        descricao: `${dto.interno ? '[INTERNO] ' : ''}Novo comentário adicionado`,
      },
    });

    // Enviar notificações
    if (!dto.interno) {
      // Se quem comentou não é o solicitante, notifica o solicitante
      if (autorId !== chamado.solicitanteId) {
        await this.prisma.notificacao.create({
          data: {
            userId: chamado.solicitanteId,
            titulo: 'Novo Comentário',
            mensagem: `Um novo comentário foi adicionado ao seu chamado #${chamado.numero}.`,
            tipo: 'INFO',
            link: `/chamados?id=${chamado.id}`,
            chamadoId: chamado.id,
          },
        }).catch((err) => console.error('Erro ao notificar solicitante sobre comentário:', err));
      }

      // Se quem comentou é o solicitante e tem técnico designado, notifica o técnico
      if (autorId === chamado.solicitanteId && chamado.tecnicoId) {
        await this.prisma.notificacao.create({
          data: {
            userId: chamado.tecnicoId,
            titulo: 'Novo Comentário do Usuário',
            mensagem: `O solicitante adicionou um comentário ao chamado #${chamado.numero}.`,
            tipo: 'INFO',
            link: `/chamados?id=${chamado.id}`,
            chamadoId: chamado.id,
          },
        }).catch((err) => console.error('Erro ao notificar técnico sobre comentário:', err));
      }
    }

    return comentario;
  }

  async findByChamado(chamadoId: string, userId: string, userRole: string) {
    const isInterno = !['usuario'].includes(userRole);

    return this.prisma.comentario.findMany({
      where: {
        chamadoId,
        deletedAt: null,
        ...(!isInterno && { interno: false }),
      },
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
      orderBy: { createdAt: 'asc' },
    });
  }

  async remove(id: string, userId: string, userRole: string) {
    const comentario = await this.prisma.comentario.findFirst({
      where: { id, deletedAt: null },
    });
    if (!comentario) throw new NotFoundException('Comentário não encontrado');

    // Só o autor ou admin podem remover
    if (comentario.autorId !== userId && !['administrador', 'gestor'].includes(userRole)) {
      throw new ForbiddenException('Você não pode remover este comentário');
    }

    await this.prisma.comentario.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: 'Comentário removido com sucesso' };
  }
}
