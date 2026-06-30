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
import { ComentariosService } from './comentarios.service';
import { CreateComentarioDto } from './dto/create-comentario.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('comentarios')
@ApiBearerAuth('JWT-Auth')
@Controller('chamados/:chamadoId/comentarios')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ComentariosController {
  constructor(private readonly service: ComentariosService) {}

  @Post()
  @ApiOperation({ summary: 'Adicionar comentário ao chamado' })
  create(
    @Param('chamadoId', ParseUUIDPipe) chamadoId: string,
    @Body() dto: CreateComentarioDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.create(chamadoId, dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar comentários do chamado' })
  findByChamado(
    @Param('chamadoId', ParseUUIDPipe) chamadoId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.service.findByChamado(chamadoId, userId, userRole);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remover comentário' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') userRole: string,
  ) {
    return this.service.remove(id, userId, userRole);
  }
}
