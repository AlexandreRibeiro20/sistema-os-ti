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
