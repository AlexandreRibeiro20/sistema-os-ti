import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDepartamentoDto } from './dto/create-departamento.dto';
import { PaginationDto, paginate } from '../common/dto/pagination.dto';
import { PartialType } from '@nestjs/swagger';

@Injectable()
export class DepartamentosService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateDepartamentoDto) {
    if (dto.sigla) {
      const exists = await this.prisma.departamento.findUnique({ where: { sigla: dto.sigla } });
      if (exists) throw new ConflictException('Sigla já cadastrada');
    }
    return this.prisma.departamento.create({ data: dto });
  }

  async findAll(pagination: PaginationDto) {
    const { page = 1, limit = 15, search, sortBy = 'nome', sortOrder = 'asc' } = pagination;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      ...(search && {
        OR: [
          { nome: { contains: search } },
          { sigla: { contains: search } },
          { responsavel: { contains: search } },
        ],
      }),
    };

    const [departamentos, total] = await this.prisma.$transaction([
      this.prisma.departamento.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { users: true, chamados: true, equipamentos: true } },
        },
      }),
      this.prisma.departamento.count({ where }),
    ]);

    return paginate(departamentos, total, page, limit);
  }

  async findOne(id: string) {
    const dep = await this.prisma.departamento.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { users: true, chamados: true, equipamentos: true } },
        users: {
          where: { isActive: true, deletedAt: null },
          select: { id: true, nome: true, cargo: true, email: true },
          take: 10,
        },
      },
    });
    if (!dep) throw new NotFoundException('Departamento não encontrado');
    return dep;
  }

  async update(id: string, dto: Partial<CreateDepartamentoDto>) {
    await this.findOne(id);
    return this.prisma.departamento.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    const dep = await this.findOne(id);
    await this.prisma.departamento.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return { message: `Departamento "${dep.nome}" removido com sucesso` };
  }
}
