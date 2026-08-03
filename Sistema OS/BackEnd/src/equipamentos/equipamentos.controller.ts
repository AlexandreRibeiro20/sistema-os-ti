import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { EquipamentosService } from './equipamentos.service';
import { CreateEquipamentoDto } from './dto/create-equipamento.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('equipamentos')
@ApiBearerAuth('JWT-Auth')
@Controller('equipamentos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EquipamentosController {
  constructor(private readonly service: EquipamentosService) {}

  @Post()
  @Permissions('equipamentos:manage')
  @ApiOperation({ summary: 'Cadastrar equipamento' })
  create(@Body() dto: CreateEquipamentoDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar equipamentos com filtros' })
  findAll(@Query() filters: any, @CurrentUser('sub') userId: string) {
    return this.service.findAll(filters, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar equipamento por ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('sub') userId: string) {
    return this.service.findOne(id, userId);
  }

  @Patch(':id')
  @Permissions('equipamentos:manage')
  @ApiOperation({ summary: 'Atualizar equipamento (parcial)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: Partial<CreateEquipamentoDto>) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Permissions('equipamentos:manage')
  @ApiOperation({ summary: 'Remover equipamento (soft delete)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
