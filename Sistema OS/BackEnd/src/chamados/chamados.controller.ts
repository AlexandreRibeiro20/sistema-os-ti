import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiBody } from '@nestjs/swagger';
import { ChamadosService } from './chamados.service';
import { CreateChamadoDto } from './dto/create-chamado.dto';
import { UpdateChamadoDto } from './dto/update-chamado.dto';
import { FilterChamadosDto } from './dto/filter-chamados.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('chamados')
@ApiBearerAuth('JWT-Auth')
@Controller('chamados')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ChamadosController {
  constructor(private readonly chamadosService: ChamadosService) {}

  @Post()
  @Permissions('chamados:create')
  @ApiOperation({
    summary: 'Abrir novo chamado (OS)',
    description: 'Cria uma nova Ordem de Serviço',
  })
  @ApiResponse({ status: 201, description: 'Chamado criado com sucesso' })
  async create(@Body() dto: CreateChamadoDto, @CurrentUser('sub') userId: string) {
    return this.chamadosService.create(dto, userId);
  }

  @Get()
  @Permissions('chamados:read')
  @ApiOperation({
    summary: 'Listar chamados',
    description:
      'Lista chamados com filtros e paginação. Usuários comuns veem apenas seus próprios chamados.',
  })
  async findAll(
    @Query() filters: FilterChamadosDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.chamadosService.findAll(filters, userId, userRole);
  }

  @Get(':id')
  @Permissions('chamados:read')
  @ApiOperation({
    summary: 'Detalhes do chamado',
    description: 'Retorna chamado com comentários, histórico e anexos',
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.chamadosService.findOne(id, userId, userRole);
  }

  @Patch(':id')
  @Permissions('chamados:update')
  @ApiOperation({
    summary: 'Atualizar chamado',
    description: 'Atualiza campos, status ou técnico do chamado',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateChamadoDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.chamadosService.update(id, dto, userId, userRole);
  }

  @Patch(':id/atribuir')
  @Permissions('chamados:assign')
  @ApiOperation({ summary: 'Atribuir técnico ao chamado' })
  @ApiBody({ schema: { type: 'object', properties: { tecnicoId: { type: 'string' } } } })
  async atribuirTecnico(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('tecnicoId') tecnicoId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.chamadosService.atribuirTecnico(id, tecnicoId, userId);
  }

  @Patch(':id/avaliar')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Avaliar atendimento',
    description: 'Permite ao solicitante avaliar o chamado finalizado (1-5)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        nota: { type: 'number', minimum: 1, maximum: 5 },
        comentario: { type: 'string' },
      },
    },
  })
  async avaliar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('nota') nota: number,
    @Body('comentario') comentario: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.chamadosService.avaliar(id, nota, comentario, userId);
  }

  @Get(':id/historico')
  @Permissions('chamados:read')
  @ApiOperation({ summary: 'Histórico/timeline do chamado' })
  async getHistorico(@Param('id', ParseUUIDPipe) id: string) {
    return this.chamadosService.getHistorico(id);
  }

  @Get(':id/anexos')
  @Permissions('chamados:read')
  @ApiOperation({
    summary: 'Listar anexos do chamado',
    description:
      'Retorna todos os arquivos anexados ao chamado, ordenados por data de envio (mais recente primeiro)',
  })
  async getAnexos(@Param('id', ParseUUIDPipe) id: string) {
    return this.chamadosService.getAnexos(id);
  }

  @Delete(':id')
  @Permissions('chamados:delete')
  @ApiOperation({
    summary: 'Remover chamado (soft delete)',
    description: 'Apenas administradores e gestores',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.chamadosService.remove(id, userId, userRole);
  }
}
