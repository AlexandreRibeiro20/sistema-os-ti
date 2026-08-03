import { Controller, Get, Patch, Delete, Param, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('notifications')
@ApiBearerAuth('JWT-Auth')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar notificações do usuário' })
  findByUser(
    @CurrentUser('sub') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.service.findByUser(userId, +page, +limit);
  }

  @Get('nao-lidas')
  @ApiOperation({ summary: 'Contar notificações não lidas' })
  contarNaoLidas(@CurrentUser('sub') userId: string) {
    return this.service.contarNaoLidas(userId);
  }

  @Patch(':id/lida')
  @ApiOperation({ summary: 'Marcar notificação como lida' })
  marcarLida(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('sub') userId: string) {
    return this.service.marcarLida(id, userId);
  }

  @Patch('marcar-todas-lidas')
  @ApiOperation({ summary: 'Marcar todas notificações como lidas' })
  marcarTodasLidas(@CurrentUser('sub') userId: string) {
    return this.service.marcarTodasLidas(userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Excluir uma notificação' })
  deletar(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('sub') userId: string) {
    return this.service.deletar(id, userId);
  }

  @Delete()
  @ApiOperation({ summary: 'Limpar todas as notificações' })
  deletarTodas(@CurrentUser('sub') userId: string) {
    return this.service.deletarTodas(userId);
  }
}
