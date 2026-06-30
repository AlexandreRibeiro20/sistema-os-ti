import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

class CreateRoleDto {
  @ApiProperty() @IsString() @IsNotEmpty() name: string;
  @ApiProperty() @IsString() @IsNotEmpty() slug: string;
  @ApiProperty({ required: false }) @IsString() description?: string;
}

@ApiTags('roles')
@ApiBearerAuth('JWT-Auth')
@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('administrador')
export class RolesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Listar perfis de acesso' })
  findAll() {
    return this.prisma.role.findMany({
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhes do perfil' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    });
  }

  @Post()
  @ApiOperation({ summary: 'Criar novo perfil' })
  create(@Body() dto: CreateRoleDto) {
    return this.prisma.role.create({ data: dto });
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover perfil' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.prisma.role.delete({ where: { id } });
    return { message: 'Perfil removido' };
  }
}
