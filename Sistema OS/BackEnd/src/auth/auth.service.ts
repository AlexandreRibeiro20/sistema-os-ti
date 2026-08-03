import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { StatusUsuario } from '@prisma/client';
import { isValidCPF, sanitizeCPF } from '../common/utils/cpf.validator';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private notificationsService: NotificationsService,
  ) {}

  async login(loginDto: LoginDto, req: any) {
    const { email, senha } = loginDto;

    // Busca usuário com role e permissões
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
        departamento: { select: { id: true, nome: true, sigla: true } },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Usuário inativo. Entre em contato com o administrador.');
    }

    if (user.status === StatusUsuario.PENDENTE_APROVACAO) {
      throw new UnauthorizedException('Aguardando aprovação do administrador.');
    }

    if (user.status === StatusUsuario.BLOQUEADO) {
      throw new UnauthorizedException('Conta bloqueada.');
    }

    if (user.status === StatusUsuario.INATIVO) {
      throw new UnauthorizedException('Conta inativa.');
    }

    const senhaValida = await bcrypt.compare(senha, user.senha);
    if (!senhaValida) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    // Gera tokens
    const tokens = await this.generateTokens(user);

    // Salva refresh token
    await this.saveRefreshToken(user.id, tokens.refreshToken, req);

    // Atualiza último login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Log de auditoria
    await this.prisma.auditLog.create({
      data: {
        acao: 'LOGIN',
        modulo: 'auth',
        userId: user.id,
        ipAddress: req?.ip,
        userAgent: req?.get('user-agent'),
        detalhes: `Login realizado com sucesso`,
      },
    });

    this.logger.log(`Login: ${user.email} | IP: ${req?.ip}`);

    const permissions = user.role.permissions.map((rp) => rp.permission.slug);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: this.configService.get<string>('jwt.expiresIn'),
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        cargo: user.cargo,
        matricula: user.matricula,
        avatar: user.avatar,
        role: { id: user.role.id, name: user.role.name, slug: user.role.slug },
        permissions,
        departamento: user.departamento,
      },
    };
  }

  async refreshToken(dto: RefreshTokenDto) {
    const { refreshToken } = dto;

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: { include: { role: true } } },
    });

    if (!storedToken || storedToken.isRevoked) {
      throw new UnauthorizedException('Refresh token inválido ou revogado');
    }

    if (new Date() > storedToken.expiresAt) {
      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { isRevoked: true },
      });
      throw new UnauthorizedException('Refresh token expirado. Faça login novamente.');
    }

    if (!storedToken.user.isActive) {
      throw new UnauthorizedException('Usuário inativo');
    }

    // Revoga o token atual (rotação)
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { isRevoked: true },
    });

    // Gera novos tokens
    const tokens = await this.generateTokens(storedToken.user);
    await this.saveRefreshToken(storedToken.user.id, tokens.refreshToken, null);

    return tokens;
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { token: refreshToken, userId },
        data: { isRevoked: true },
      });
    } else {
      // Revoga todos os tokens do usuário
      await this.prisma.refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        acao: 'LOGOUT',
        modulo: 'auth',
        userId,
        detalhes: 'Logout realizado',
      },
    });

    return { message: 'Logout realizado com sucesso' };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    // Não revela se o e-mail existe (segurança)
    if (!user) {
      return {
        message: 'Se o e-mail estiver cadastrado, você receberá as instruções em breve.',
      };
    }

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 horas

    await this.prisma.passwordReset.create({
      data: { userId: user.id, token, expiresAt },
    });

    // TODO: Enviar e-mail com o token
    this.logger.log(`Password reset solicitado para: ${user.email} | Token: ${token}`);

    return {
      message: 'Se o e-mail estiver cadastrado, você receberá as instruções em breve.',
      // Em dev, retorna o token para facilitar testes:
      ...(this.configService.get('app.env') === 'development' && { devToken: token }),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (dto.novaSenha !== dto.confirmarSenha) {
      throw new BadRequestException('As senhas não conferem');
    }

    const reset = await this.prisma.passwordReset.findUnique({
      where: { token: dto.token },
      include: { user: true },
    });

    if (!reset) {
      throw new NotFoundException('Token inválido ou já utilizado');
    }

    if (reset.usedAt) {
      throw new BadRequestException('Token já utilizado');
    }

    if (new Date() > reset.expiresAt) {
      throw new BadRequestException('Token expirado. Solicite um novo.');
    }

    const hashedPassword = await bcrypt.hash(
      dto.novaSenha,
      this.configService.get<number>('app.bcryptRounds', 10),
    );

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: reset.userId },
        data: { senha: hashedPassword },
      }),
      this.prisma.passwordReset.update({
        where: { id: reset.id },
        data: { usedAt: new Date() },
      }),
      // Revoga todos refresh tokens
      this.prisma.refreshToken.updateMany({
        where: { userId: reset.userId },
        data: { isRevoked: true },
      }),
    ]);

    this.logger.log(`Senha redefinida para: ${reset.user.email}`);

    return { message: 'Senha redefinida com sucesso. Faça login com a nova senha.' };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        nome: true,
        email: true,
        telefone: true,
        cargo: true,
        matricula: true,
        avatar: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        role: { select: { id: true, name: true, slug: true } },
        departamento: { select: { id: true, nome: true, sigla: true } },
      },
    });

    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async checkCpf(cpfRaw: string) {
    const cleanCpf = sanitizeCPF(cpfRaw);
    if (!cleanCpf || !isValidCPF(cleanCpf)) {
      return {
        valid: false,
        exists: false,
        message: 'CPF em formato ou com dígitos verificadores inválidos.',
      };
    }

    const existingUser = await this.prisma.user.findFirst({
      where: { cpf: cleanCpf },
      select: { id: true, email: true, status: true },
    });

    if (existingUser) {
      return {
        valid: true,
        exists: true,
        message: 'Este CPF já possui cadastro no sistema. Se você já tem uma conta, faça login ou recupere sua senha.',
      };
    }

    return {
      valid: true,
      exists: false,
      message: 'CPF válido e liberado para primeiro acesso.',
    };
  }

  async register(registerDto: RegisterDto, req: any) {
    const { 
      nome, cpf, email, telefone, departamentoId, cargo, matricula, senha, confirmarSenha, aceiteLgpd 
    } = registerDto;

    if (senha !== confirmarSenha) {
      throw new BadRequestException('As senhas não conferem');
    }

    const cleanCpf = sanitizeCPF(cpf);
    if (!isValidCPF(cleanCpf)) {
      throw new BadRequestException('O CPF informado é inválido.');
    }

    // Verificar domínios permitidos (se configurado)
    const allowedDomainsStr = this.configService.get<string>('ALLOWED_EMAIL_DOMAINS');
    if (allowedDomainsStr && allowedDomainsStr.trim() !== '*') {
      const allowedDomains = allowedDomainsStr.split(',').map(d => d.trim().toLowerCase());
      const domain = email.substring(email.lastIndexOf('@')).toLowerCase();
      if (!allowedDomains.includes(domain)) {
        throw new BadRequestException(`O e-mail deve pertencer a um dos domínios permitidos: ${allowedDomains.join(', ')}`);
      }
    }

    // Verificar se CPF já existe
    const existingCpf = await this.prisma.user.findFirst({ where: { cpf: cleanCpf } });
    if (existingCpf) {
      throw new BadRequestException('Já existe uma conta cadastrada para este CPF.');
    }

    // Verificar se E-mail já existe
    const cleanEmail = email.toLowerCase().trim();
    const existingEmail = await this.prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingEmail) {
      throw new BadRequestException('Já existe uma conta cadastrada para este E-mail.');
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(
      senha,
      this.configService.get<number>('app.bcryptRounds', 10),
    );

    // Buscar a Role 'usuario'
    const role = await this.prisma.role.findUnique({ where: { slug: 'usuario' } });
    if (!role) {
      throw new NotFoundException('Role padrão "usuario" não encontrada no sistema.');
    }

    // Criar o usuário
    const user = await this.prisma.user.create({
      data: {
        nome,
        cpf: cleanCpf,
        email: cleanEmail,
        senha: hashedPassword,
        telefone,
        departamentoId,
        cargo,
        matricula,
        roleId: role.id,
        status: StatusUsuario.PENDENTE_APROVACAO,
        aceiteLgpd,
        dataAceiteLgpd: aceiteLgpd ? new Date() : null,
        ipAceiteLgpd: aceiteLgpd ? req?.ip : null,
        versaoTermoLgpd: aceiteLgpd ? '1.0' : null,
      },
    });

    // Registrar log
    await this.prisma.auditLog.create({
      data: {
        acao: 'CADASTRO',
        modulo: 'auth',
        userId: user.id,
        ipAddress: req?.ip,
        userAgent: req?.get('user-agent'),
        detalhes: 'Novo cadastro realizado (Aguardando Aprovação)',
      },
    });

    this.logger.log(`Novo cadastro: ${user.email} | IP: ${req?.ip}`);

    // Notificar todos os administradores e técnicos sobre o novo cadastro
    try {
      const staff = await this.prisma.user.findMany({
        where: {
          isActive: true,
          status: StatusUsuario.ATIVO,
          role: { slug: { in: ['administrador', 'tecnico', 'gestor'] } },
        },
        select: { id: true },
      });

      const departamentoNome = user.departamentoId
        ? (await this.prisma.departamento.findUnique({ where: { id: user.departamentoId }, select: { nome: true } }))?.nome
        : null;

      await Promise.all(
        staff.map((s) =>
          this.notificationsService.create({
            userId: s.id,
            titulo: '🔔 Novo Servidor Aguardando Aprovação',
            mensagem: `${nome} (${departamentoNome || 'Sem secretaria'}) solicitou acesso ao sistema. Analise e aprove ou rejeite o cadastro.`,
            tipo: 'AVISO',
            link: '/configuracoes',
          }),
        ),
      );
    } catch (err) {
      this.logger.error('Erro ao notificar equipe sobre novo cadastro', err);
    }

    return {
      message: 'Sua conta foi criada com sucesso e aguarda aprovação da equipe de TI.',
    };
  }

  // ─── MÉTODOS PRIVADOS ──────────────────────────────────────────

  private async generateTokens(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role?.slug || user.roleId,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.secret'),
        expiresIn: this.configService.get<string>('jwt.expiresIn'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.configService.get<string>('jwt.refreshExpiresIn'),
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private async saveRefreshToken(userId: string, token: string, req: any) {
    const refreshExpiry = this.configService.get<string>('jwt.refreshExpiresIn', '7d');
    const days = parseInt(refreshExpiry) || 7;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token,
        expiresAt,
        userAgent: req?.get('user-agent'),
        ipAddress: req?.ip,
      },
    });
  }
}
