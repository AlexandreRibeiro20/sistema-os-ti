import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEquipamentoDto } from './dto/create-equipamento.dto';
import { PaginationDto, paginate } from '../common/dto/pagination.dto';

@Injectable()
export class EquipamentosService {
  constructor(private prisma: PrismaService) {}

  private normalizeOptionalString(value?: string | null) {
    const normalized = value?.trim();
    return normalized || null;
  }

  private normalizeDto<T extends Partial<CreateEquipamentoDto>>(dto: T) {
    const data: Partial<CreateEquipamentoDto> = { ...dto };
    const fields: Array<keyof CreateEquipamentoDto> = [
      'patrimonio',
      'serial',
      'especificacoes',
      'observacoes',
      'departamentoId',
    ];

    for (const field of fields) {
      if (Object.prototype.hasOwnProperty.call(dto, field)) {
        (data as any)[field] = this.normalizeOptionalString(
          dto[field] as string | null | undefined,
        );
      }
    }

    return data;
  }

  async create(dto: CreateEquipamentoDto) {
    const data = this.normalizeDto(dto);

    if (data.patrimonio) {
      const patrimonioExists = await this.prisma.equipamento.findFirst({
        where: { patrimonio: data.patrimonio, deletedAt: null },
      });
      if (patrimonioExists)
        throw new ConflictException(`Patrimonio ${data.patrimonio} ja cadastrado`);
    }

    if (data.serial) {
      const serialExists = await this.prisma.equipamento.findFirst({
        where: { serial: data.serial, deletedAt: null },
      });
      if (serialExists) throw new ConflictException(`Numero de serie ${data.serial} ja cadastrado`);
    }

    return this.prisma.equipamento.create({
      data: {
        ...data,
        dataAquisicao: dto.dataAquisicao ? new Date(dto.dataAquisicao) : undefined,
        garantiaAte: dto.garantiaAte ? new Date(dto.garantiaAte) : undefined,
      } as any,
      include: {
        departamento: { select: { id: true, nome: true, sigla: true } },
      },
    });
  }

  async findAll(
    filters: PaginationDto & { tipo?: string; status?: string; departamentoId?: string },
    userId?: string,
  ) {
    const page = Number(filters.page) || 1;
    const limit = Number(filters.limit) || 15;
    const {
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      tipo,
      status,
      departamentoId,
    } = filters;
    const skip = (page - 1) * limit;

    let targetDepartamentoId = departamentoId;

    if (userId) {
      const currentUser = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { role: true },
      });
      if (currentUser?.role?.slug === 'usuario' && currentUser.departamentoId) {
        targetDepartamentoId = currentUser.departamentoId;
      }
    }

    const where: any = {
      deletedAt: null,
      ...(tipo && { tipo }),
      ...(status && { status }),
      ...(targetDepartamentoId && { departamentoId: targetDepartamentoId }),
      ...(search && {
        OR: [
          { patrimonio: { contains: search } },
          { serial: { contains: search } },
          { marca: { contains: search } },
          { modelo: { contains: search } },
        ],
      }),
    };

    const [equipamentos, total] = await this.prisma.$transaction([
      this.prisma.equipamento.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          departamento: { select: { id: true, nome: true, sigla: true } },
          _count: { select: { chamados: true } },
        },
      }),
      this.prisma.equipamento.count({ where }),
    ]);

    return paginate(equipamentos, total, page, limit);
  }

  async findOne(id: string, userId?: string) {
    const eq = await this.prisma.equipamento.findFirst({
      where: { id, deletedAt: null },
      include: {
        departamento: { select: { id: true, nome: true, sigla: true } },
        chamados: {
          select: { id: true, numero: true, titulo: true, status: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: { select: { chamados: true } },
      },
    });
    if (!eq) throw new NotFoundException('Equipamento não encontrado');

    if (userId) {
      const currentUser = await this.prisma.user.findUnique({
        where: { id: userId },
        include: { role: true },
      });
      if (currentUser?.role?.slug === 'usuario' && currentUser.departamentoId) {
        if (eq.departamentoId !== currentUser.departamentoId) {
          throw new ForbiddenException('Você só possui permissão para visualizar equipamentos pertencentes ao seu setor/departamento.');
        }
      }
    }

    return eq;
  }

  async update(id: string, dto: Partial<CreateEquipamentoDto>) {
    await this.findOne(id);
    const data = this.normalizeDto(dto);

    if (data.patrimonio) {
      const conflict = await this.prisma.equipamento.findFirst({
        where: { patrimonio: data.patrimonio, deletedAt: null, NOT: { id } },
      });
      if (conflict) throw new ConflictException(`Patrimonio ${data.patrimonio} ja em uso`);
    }

    if (data.serial) {
      const serialExists = await this.prisma.equipamento.findFirst({
        where: { serial: data.serial, deletedAt: null, NOT: { id } },
      });
      if (serialExists) throw new ConflictException(`Numero de serie ${data.serial} ja cadastrado`);
    }

    return this.prisma.equipamento.update({
      where: { id },
      data: {
        ...data,
        dataAquisicao: dto.dataAquisicao ? new Date(dto.dataAquisicao) : undefined,
        garantiaAte: dto.garantiaAte ? new Date(dto.garantiaAte) : undefined,
      } as any,
      include: {
        departamento: { select: { id: true, nome: true, sigla: true } },
      },
    });
  }

  async remove(id: string) {
    const eq = await this.findOne(id);
    await this.prisma.equipamento.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { message: `Equipamento ${eq.patrimonio} - ${eq.modelo} removido com sucesso` };
  }
}
