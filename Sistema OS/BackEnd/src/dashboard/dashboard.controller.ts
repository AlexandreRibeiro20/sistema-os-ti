import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('dashboard')
@ApiBearerAuth('JWT-Auth')
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('resumo')
  @Permissions('dashboard:read')
  @ApiOperation({ summary: 'Resumo geral de chamados e KPIs' })
  getResumo(@CurrentUser('sub') userId: string, @CurrentUser('role') userRole: string) {
    return this.dashboardService.getResumo(userId, userRole);
  }

  @Get('chamados-por-status')
  @Permissions('dashboard:read')
  @ApiOperation({ summary: 'Distribuição de chamados por status' })
  getChamadosPorStatus() {
    return this.dashboardService.getChamadosPorStatus();
  }

  @Get('chamados-por-prioridade')
  @Permissions('dashboard:read')
  @ApiOperation({ summary: 'Distribuição de chamados por prioridade' })
  getChamadosPorPrioridade() {
    return this.dashboardService.getChamadosPorPrioridade();
  }

  @Get('chamados-por-categoria')
  @Permissions('dashboard:read')
  @ApiOperation({ summary: 'Chamados agrupados por categoria' })
  getChamadosPorCategoria() {
    return this.dashboardService.getChamadosPorCategoria();
  }

  @Get('chamados-por-tecnico')
  @Permissions('dashboard:read')
  @ApiOperation({ summary: 'Carga de trabalho por técnico' })
  getChamadosPorTecnico() {
    return this.dashboardService.getChamadosPorTecnico();
  }

  @Get('chamados-por-periodo')
  @Permissions('dashboard:read')
  @ApiQuery({ name: 'periodo', enum: ['dia', 'semana', 'mes'], required: false })
  @ApiOperation({ summary: 'Chamados ao longo do tempo (dia/semana/mês)' })
  getChamadosPorPeriodo(@Query('periodo') periodo: 'dia' | 'semana' | 'mes' = 'mes') {
    return this.dashboardService.getChamadosPorPeriodo(periodo);
  }

  @Get('tempo-medio-atendimento')
  @Permissions('dashboard:read')
  @ApiOperation({ summary: 'Tempo médio de atendimento por prioridade' })
  getTempoMedioAtendimento() {
    return this.dashboardService.getTempoMedioAtendimento();
  }

  @Get('departamentos-top')
  @Permissions('dashboard:read')
  @ApiOperation({ summary: 'Departamentos com mais chamados abertos' })
  getDepartamentosComMaisChamados() {
    return this.dashboardService.getDepartamentosComMaisChamados();
  }
}
