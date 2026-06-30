import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { FilterUsersDto } from './dto/filter-users.dto';
import { paginate } from '../common/dto/pagination.dto';

const USER_SELECT = {
  id: true,
  nome: true,
  email: true,
  telefone: true,
  cargo: true,
  matricula: true,
  avatar: true,
  isActive: true,
  emailVerified: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  role: { select: { id: true, name: true, slug: true } },
  departamento: { select: { id: true, nome: true, sigla: true } },
};

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  async create(dto: CreateUserDto) {
    // Verifica e-mail duplicado
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (exists) {
      throw new ConflictException('E-mail já cadastrado no sistema');
    }

    // Verifica matrícula duplicada
    if (dto.matricula) {
      const matriculaExists = await this.prisma.user.findUnique({
        where: { matricula: dto.matricula },
      });
      if (matriculaExists) {
        throw new ConflictException('Matrícula já cadastrada');
      }
    }

    const hashedPassword = await bcrypt.hash(
      dto.senha,
      this.configService.get<number>('app.bcryptRounds', 10),
    );

    const user = await this.prisma.user.create({
      data: {
        nome: dto.nome,
        email: dto.email.toLowerCase(),
        senha: hashedPassword,
        telefone: dto.telefone,
        cargo: dto.cargo,
        matricula: dto.matricula,
        roleId: dto.roleId,
        departamentoId: dto.departamentoId,
      },
      select: USER_SELECT,
    });

    return user;
  }

  async findAll(filters: FilterUsersDto) {
    const {
      page = 1,
      limit = 15,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      roleId,
      departamentoId,
      isActive,
    } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      ...(roleId && { roleId }),
      ...(departamentoId && { departamentoId }),
      ...(isActive !== undefined && { isActive }),
      ...(search && {
        OR: [
          { nome: { contains: search } },
          { email: { contains: search } },
          { cargo: { contains: search } },
          { matricula: { contains: search } },
        ],
      }),
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: USER_SELECT,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.user.count({ where }),
    ]);

    return paginate(users, total, page, limit);
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        ...USER_SELECT,
        _count: {
          select: {
            chamadosSolicitados: true,
            chamadosAtribuidos: true,
          },
        },
      },
    });

    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);

    if (dto.email) {
      const exists = await this.prisma.user.findFirst({
        where: { email: dto.email.toLowerCase(), NOT: { id } },
      });
      if (exists) throw new ConflictException('E-mail já em uso');
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.email && { email: dto.email.toLowerCase() }),
      },
      select: USER_SELECT,
    });

    return user;
  }

  async remove(id: string, requesterId: string) {
    if (id === requesterId) {
      throw new ForbiddenException('Você não pode excluir sua própria conta');
    }

    const user = await this.findOne(id);

    // Soft delete
    await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    return { message: `Usuário ${user['nome']} removido com sucesso` };
  }

  async toggleActive(id: string, requesterId: string) {
    if (id === requesterId) {
      throw new ForbiddenException('Você não pode desativar sua própria conta');
    }

    const user = await this.findOne(id);
    const newStatus = !user['isActive'];

    await this.prisma.user.update({
      where: { id },
      data: { isActive: newStatus },
    });

    return {
      message: `Usuário ${newStatus ? 'ativado' : 'desativado'} com sucesso`,
      isActive: newStatus,
    };
  }

  async changePassword(id: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    const senhaValida = await bcrypt.compare(dto.senhaAtual, user.senha);
    if (!senhaValida) {
      throw new BadRequestException('Senha atual incorreta');
    }

    const hashedPassword = await bcrypt.hash(
      dto.novaSenha,
      this.configService.get<number>('app.bcryptRounds', 10),
    );

    await this.prisma.user.update({
      where: { id },
      data: { senha: hashedPassword },
    });

    // Revoga todos tokens existentes por segurança
    await this.prisma.refreshToken.updateMany({
      where: { userId: id },
      data: { isRevoked: true },
    });

    return { message: 'Senha alterada com sucesso' };
  }

  async resetPassword(id: string, novaSenha: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuário não encontrado');

    const hashedPassword = await bcrypt.hash(
      novaSenha,
      this.configService.get<number>('app.bcryptRounds', 10),
    );

    await this.prisma.user.update({
      where: { id },
      data: { senha: hashedPassword },
    });

    // Revoga todos tokens existentes por segurança
    await this.prisma.refreshToken.updateMany({
      where: { userId: id },
      data: { isRevoked: true },
    });

    return { message: 'Senha redefinida com sucesso' };
  }

  async updateAvatar(id: string, filename: string) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { avatar: filename },
      select: { id: true, avatar: true },
    });
    return user;
  }

  async findTecnicos() {
    return this.prisma.user.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        role: { slug: { in: ['tecnico', 'administrador', 'gestor'] } },
      },
      select: {
        id: true,
        nome: true,
        email: true,
        cargo: true,
        avatar: true,
        role: { select: { name: true, slug: true } },
        _count: {
          select: {
            chamadosAtribuidos: { where: { status: { notIn: ['FINALIZADO', 'CANCELADO'] } } },
          },
        },
      },
      orderBy: { nome: 'asc' },
    });
  }
}
