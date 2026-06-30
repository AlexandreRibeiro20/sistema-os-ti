import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { RelatoriosService } from './relatorios.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('relatorios')
@ApiBearerAuth('JWT-Auth')
@Controller('relatorios')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RelatoriosController {
  constructor(private readonly service: RelatoriosService) {}

  @Get('por-periodo')
  @Permissions('relatorios:read')
  @ApiOperation({ summary: 'Relatório por período' })
  @ApiQuery({ name: 'dataInicio', required: true, example: '2026-01-01' })
  @ApiQuery({ name: 'dataFim', required: true, example: '2026-12-31' })
  relatorioPorPeriodo(@Query('dataInicio') dataInicio: string, @Query('dataFim') dataFim: string) {
    return this.service.relatorioPorPeriodo(dataInicio, dataFim);
  }

  @Get('por-setor')
  @Permissions('relatorios:read')
  @ApiOperation({ summary: 'Relatório por setor/departamento' })
  @ApiQuery({ name: 'departamentoId', required: false })
  @ApiQuery({ name: 'dataInicio', required: false })
  @ApiQuery({ name: 'dataFim', required: false })
  relatorioPorSetor(
    @Query('departamentoId') departamentoId?: string,
    @Query('dataInicio') dataInicio?: string,
    @Query('dataFim') dataFim?: string,
  ) {
    return this.service.relatorioPorSetor(departamentoId, dataInicio, dataFim);
  }

  @Get('por-tecnico')
  @Permissions('relatorios:read')
  @ApiOperation({ summary: 'Relatório de desempenho por técnico' })
  @ApiQuery({ name: 'tecnicoId', required: false })
  @ApiQuery({ name: 'dataInicio', required: false })
  @ApiQuery({ name: 'dataFim', required: false })
  relatorioPorTecnico(
    @Query('tecnicoId') tecnicoId?: string,
    @Query('dataInicio') dataInicio?: string,
    @Query('dataFim') dataFim?: string,
  ) {
    return this.service.relatorioPorTecnico(tecnicoId, dataInicio, dataFim);
  }

  @Get('chamados')
  @Permissions('relatorios:read')
  @ApiOperation({ summary: 'Lista detalhada de chamados para exportação' })
  @ApiQuery({ name: 'dataInicio', required: false })
  @ApiQuery({ name: 'dataFim', required: false })
  @ApiQuery({ name: 'status', required: false })
  listaChamadosDetalhado(
    @Query('dataInicio') dataInicio?: string,
    @Query('dataFim') dataFim?: string,
    @Query('status') status?: string,
  ) {
    return this.service.listaChamadosDetalhado(dataInicio, dataFim, status);
  }
}
