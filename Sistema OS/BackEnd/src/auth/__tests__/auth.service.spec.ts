import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, BadRequestException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  createMockPrisma,
  mockUser,
  mockAdminRole,
} from '../../prisma/__tests__/prisma-mock.factory';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: ReturnType<typeof createMockPrisma>;
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockRequest = { ip: '127.0.0.1', get: () => 'test-agent' };

  beforeEach(async () => {
    prisma = createMockPrisma();

    jwtService = new JwtService({ secret: 'test-secret', signOptions: { expiresIn: '15m' } });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: Record<string, any> = {
                'jwt.secret': 'test-secret',
                'jwt.refreshSecret': 'test-refresh-secret',
                'jwt.expiresIn': '15m',
                'jwt.refreshExpiresIn': '7d',
                'app.env': 'development',
                'app.bcryptRounds': 10,
              };
              return map[key] ?? null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('deve autenticar com credenciais válidas', async () => {
      const user = { ...mockUser, senha: await bcrypt.hash('Admin@123', 10) };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        ...user,
        role: mockAdminRole,
        departamento: { id: 'dept-001', nome: 'TI', sigla: 'TI' },
      });
      (prisma.refreshToken.create as jest.Mock).mockResolvedValue({});
      (prisma.user.update as jest.Mock).mockResolvedValue(user);
      (prisma.auditLog.create as jest.Mock).mockResolvedValue({});

      const result = await service.login(
        { email: 'admin@prefeitura.gov.br', senha: 'Admin@123' },
        mockRequest,
      );

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('admin@prefeitura.gov.br');
    });

    it('deve rejeitar senha incorreta', async () => {
      const user = { ...mockUser, senha: await bcrypt.hash('Admin@123', 10) };
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        ...user,
        role: mockAdminRole,
        departamento: {},
      });

      await expect(
        service.login({ email: 'admin@prefeitura.gov.br', senha: 'wrong' }, mockRequest),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('deve rejeitar usuário inativo', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        ...mockUser,
        isActive: false,
        role: mockAdminRole,
      });

      await expect(
        service.login({ email: 'admin@prefeitura.gov.br', senha: 'Admin@123' }, mockRequest),
      ).rejects.toThrow('Usuário inativo');
    });
  });

  describe('refreshToken', () => {
    it('deve renovar tokens com refresh válido', async () => {
      const stored = {
        id: 'rt-1',
        token: 'valid-refresh',
        isRevoked: false,
        expiresAt: new Date(Date.now() + 86400000),
        userId: mockUser.id,
        user: { ...mockUser, role: mockAdminRole, isActive: true },
      };
      (prisma.refreshToken.findUnique as jest.Mock).mockResolvedValue(stored);
      (prisma.refreshToken.update as jest.Mock).mockResolvedValue({});
      (prisma.refreshToken.create as jest.Mock).mockResolvedValue({});

      const result = await service.refreshToken({ refreshToken: 'valid-refresh' });

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('deve rejeitar refresh token revogado', async () => {
      (prisma.refreshToken.findUnique as jest.Mock).mockResolvedValue({
        id: 'rt-1',
        token: 'revoked',
        isRevoked: true,
        expiresAt: new Date(Date.now() + 86400000),
        userId: mockUser.id,
        user: { ...mockUser, role: mockAdminRole },
      });

      await expect(service.refreshToken({ refreshToken: 'revoked' })).rejects.toThrow(
        'Refresh token inválido',
      );
    });
  });

  describe('forgotPassword', () => {
    it('deve gerar token para usuário existente', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (prisma.passwordReset.create as jest.Mock).mockResolvedValue({});

      const result: any = await service.forgotPassword({ email: 'admin@prefeitura.gov.br' });

      expect(result.message).toContain('e-mail');
      expect(result.devToken).toBeDefined();
    });

    it('não deve revelar se e-mail não existe', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result: any = await service.forgotPassword({ email: 'notfound@test.com' });

      expect(result.message).toContain('e-mail');
      expect(result.devToken).toBeUndefined();
    });
  });

  describe('getProfile', () => {
    it('deve retornar perfil do usuário', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await service.getProfile(mockUser.id);

      expect(result.id).toBe(mockUser.id);
    });

    it('deve lançar NotFoundException se não existir', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.getProfile('inexistente')).rejects.toThrow(NotFoundException);
    });
  });
});
