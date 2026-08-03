import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    userId: string;
    titulo: string;
    mensagem: string;
    tipo?: string;
    link?: string;
    chamadoId?: string;
  }) {
    return this.prisma.notificacao.create({
      data: {
        userId: data.userId,
        titulo: data.titulo,
        mensagem: data.mensagem,
        tipo: (data.tipo as any) || 'INFO',
        link: data.link,
        chamadoId: data.chamadoId,
      },
    });
  }

  async findByUser(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [notificacoes, total, naoLidas] = await this.prisma.$transaction([
      this.prisma.notificacao.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          chamado: { select: { id: true, numero: true, titulo: true } },
        },
      }),
      this.prisma.notificacao.count({ where: { userId } }),
      this.prisma.notificacao.count({ where: { userId, lida: false } }),
    ]);

    return { notificacoes, total, naoLidas, page, limit };
  }

  async marcarLida(id: string, userId: string) {
    return this.prisma.notificacao.update({
      where: { id, userId },
      data: { lida: true, lidaEm: new Date() },
    });
  }

  async marcarTodasLidas(userId: string) {
    const { count } = await this.prisma.notificacao.updateMany({
      where: { userId, lida: false },
      data: { lida: true, lidaEm: new Date() },
    });
    return { message: `${count} notificações marcadas como lidas` };
  }

  async contarNaoLidas(userId: string) {
    const count = await this.prisma.notificacao.count({
      where: { userId, lida: false },
    });
    return { count };
  }

  async deletar(id: string, userId: string) {
    // Garante que a notificação existe e pertence ao usuário
    await this.prisma.notificacao.findFirstOrThrow({
      where: { id, userId },
    });

    return this.prisma.notificacao.delete({
      where: { id },
    });
  }

  async deletarTodas(userId: string) {
    const { count } = await this.prisma.notificacao.deleteMany({
      where: { userId },
    });
    return { message: `${count} notificações excluídas com sucesso` };
  }
}
