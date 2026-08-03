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
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  ForbiddenException,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { FilterUsersDto } from './dto/filter-users.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { multerAvatarConfig } from '../uploads/multer.config';

@ApiTags('users')
@ApiBearerAuth('JWT-Auth')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Criar usuário', description: 'Cria um novo usuário no sistema' })
  @ApiResponse({ status: 201, description: 'Usuário criado com sucesso' })
  @ApiResponse({ status: 409, description: 'E-mail ou matrícula já cadastrados' })
  async create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get()
  @Permissions('users:read')
  @ApiOperation({
    summary: 'Listar usuários',
    description: 'Lista todos os usuários com paginação e filtros',
  })
  @ApiResponse({ status: 200, description: 'Lista de usuários' })
  async findAll(@Query() filters: FilterUsersDto) {
    return this.usersService.findAll(filters);
  }

  @Get('tecnicos')
  @ApiOperation({
    summary: 'Listar técnicos disponíveis',
    description: 'Lista técnicos ativos para atribuição de chamados',
  })
  async findTecnicos() {
    return this.usersService.findTecnicos();
  }

  @Get('pendentes')
  @Permissions('users:manage')
  @ApiOperation({
    summary: 'Listar usuários pendentes',
    description: 'Lista usuários com status PENDENTE_APROVACAO',
  })
  async findPendentes() {
    return this.usersService.findPendentes();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar usuário por ID' })
  @ApiResponse({ status: 200, description: 'Dados do usuário' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Put(':id')
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Atualizar usuário' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar perfil do próprio usuário ou gerenciar' })
  async updateProfile(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser('sub') requesterId: string,
    @CurrentUser('role') requesterRole: string,
  ) {
    if (id !== requesterId && !['administrador', 'gestor'].includes(requesterRole)) {
      throw new ForbiddenException('Você não tem permissão para alterar o perfil de outro usuário');
    }
    return this.usersService.update(id, dto);
  }

  @Patch(':id/toggle-active')
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Ativar/desativar usuário' })
  async toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') requesterId: string,
  ) {
    return this.usersService.toggleActive(id, requesterId);
  }

  @Patch(':id/aprovar')
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Aprovar cadastro de usuário' })
  async aprovar(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') requesterId: string,
    @Req() req: any,
  ) {
    return this.usersService.aprovar(id, requesterId, req);
  }

  @Patch(':id/rejeitar')
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Rejeitar cadastro de usuário' })
  async rejeitar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('motivo') motivo: string,
    @CurrentUser('sub') requesterId: string,
    @Req() req: any,
  ) {
    return this.usersService.rejeitar(id, requesterId, motivo, req);
  }

  @Patch(':id/bloquear')
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Bloquear usuário' })
  async bloquear(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('motivo') motivo: string,
    @CurrentUser('sub') requesterId: string,
    @Req() req: any,
  ) {
    return this.usersService.bloquear(id, requesterId, motivo, req);
  }

  @Patch(':id/desbloquear')
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Desbloquear usuário' })
  async desbloquear(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('sub') requesterId: string,
    @Req() req: any,
  ) {
    return this.usersService.desbloquear(id, requesterId, req);
  }

  @Patch(':id/change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Alterar senha do usuário' })
  async changePassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangePasswordDto,
    @CurrentUser('sub') requesterId: string,
  ) {
    return this.usersService.changePassword(id, dto);
  }

  @Patch(':id/reset-password')
  @Permissions('users:manage')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Redefinir senha de qualquer usuário (Admin)' })
  async resetPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.usersService.resetPassword(id, dto.novaSenha);
  }

  @Patch(':id/avatar')
  @UseInterceptors(FileInterceptor('avatar', multerAvatarConfig))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { avatar: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({ summary: 'Atualizar foto de perfil' })
  async updateAvatar(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.usersService.updateAvatar(id, file.filename);
  }

  @Delete(':id')
  @Permissions('users:manage')
  @ApiOperation({ summary: 'Remover usuário (soft delete)' })
  @ApiResponse({ status: 200, description: 'Usuário removido com sucesso' })
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('sub') requesterId: string) {
    return this.usersService.remove(id, requesterId);
  }
}
