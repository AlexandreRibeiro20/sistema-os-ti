import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DepartamentosService } from './departamentos.service';
import { CreateDepartamentoDto } from './dto/create-departamento.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

import { Public } from '../common/decorators/public.decorator';

@ApiTags('departamentos')
@ApiBearerAuth('JWT-Auth')
@Controller('departamentos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DepartamentosController {
  constructor(private readonly service: DepartamentosService) {}

  @Post()
  @Permissions('departamentos:manage')
  @ApiOperation({ summary: 'Criar departamento' })
  create(@Body() dto: CreateDepartamentoDto) {
    return this.service.create(dto);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Listar departamentos' })
  findAll(@Query() pagination: PaginationDto) {
    return this.service.findAll(pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar departamento por ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Put(':id')
  @Permissions('departamentos:manage')
  @ApiOperation({ summary: 'Atualizar departamento' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<CreateDepartamentoDto>) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Permissions('departamentos:manage')
  @ApiOperation({ summary: 'Remover departamento (soft delete)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
