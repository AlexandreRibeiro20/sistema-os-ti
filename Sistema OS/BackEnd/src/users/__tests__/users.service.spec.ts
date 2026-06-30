import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { createMockPrisma, mockUser } from '../../prisma/__tests__/prisma-mock.factory';
import { CreateUserDto } from '../dto/create-user.dto';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: ReturnType<typeof createMockPrisma>;

  beforeEach(async () => {
    prisma = createMockPrisma();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: Record<string, any> = { 'app.bcryptRounds': 10 };
              return map[key] ?? null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('create', () => {
    const createDto: CreateUserDto = {
      nome: 'Novo Usuário',
      email: 'novo@prefeitura.gov.br',
      senha: 'Senha@123',
      telefone: '(11) 98888-8888',
      cargo: 'Analista',
      matricula: '002',
      roleId: 'role-user',
      departamentoId: 'dept-001',
    };

    it('deve criar usuário com dados válidos', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        ...mockUser,
        ...createDto,
        senha: undefined,
      });

      const result = await service.create(createDto);

      expect(result.email).toBe('novo@prefeitura.gov.br');
    });

    it('deve rejeitar e-mail duplicado', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      await expect(service.create(createDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('deve retornar lista paginada', async () => {
      (prisma.$transaction as jest.Mock).mockResolvedValue([[mockUser], 1]);

      const result = await service.findAll({} as any);

      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('findOne', () => {
    it('deve retornar usuário por ID', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(mockUser);

      const result = await service.findOne(mockUser.id);

      expect(result.id).toBe(mockUser.id);
    });

    it('deve lançar NotFoundException se não existir', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne('inexistente')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('deve atualizar usuário', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(mockUser);
      (prisma.user.update as jest.Mock).mockResolvedValue({ ...mockUser, nome: 'Atualizado' });

      const result = await service.update(mockUser.id, { nome: 'Atualizado' });

      expect(result.nome).toBe('Atualizado');
    });
  });

  describe('remove', () => {
    it('deve fazer soft delete', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(mockUser);
      (prisma.user.update as jest.Mock).mockResolvedValue({});

      const result = await service.remove(mockUser.id, 'other-user');

      expect(result.message).toContain('sucesso');
    });

    it('deve impedir auto-exclusão', async () => {
      await expect(service.remove(mockUser.id, mockUser.id)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('toggleActive', () => {
    it('deve alternar status', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(mockUser);
      (prisma.user.update as jest.Mock).mockResolvedValue({});

      const result = await service.toggleActive(mockUser.id, 'other-user');

      expect(result.isActive).toBe(false);
    });
  });

  describe('changePassword', () => {
    it('deve alterar senha com dados corretos', async () => {
      const hashed = await require('bcrypt').hash('SenhaAtual@123', 10);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({ ...mockUser, senha: hashed });
      (prisma.user.update as jest.Mock).mockResolvedValue({});
      (prisma.refreshToken.updateMany as jest.Mock).mockResolvedValue({});

      const result = await service.changePassword(mockUser.id, {
        senhaAtual: 'SenhaAtual@123',
        novaSenha: 'NovaSenha@456',
      });

      expect(result.message).toContain('sucesso');
    });

    it('deve rejeitar senha atual incorreta', async () => {
      const hashed = await require('bcrypt').hash('SenhaCorreta@123', 10);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({ ...mockUser, senha: hashed });

      await expect(
        service.changePassword(mockUser.id, { senhaAtual: 'Errada@123', novaSenha: 'Nova@456' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findTecnicos', () => {
    it('deve retornar lista de técnicos', async () => {
      (prisma.user.findMany as jest.Mock).mockResolvedValue([
        { ...mockUser, _count: { chamadosAtribuidos: 2 } },
      ]);

      const result = await service.findTecnicos();

      expect(result).toHaveLength(1);
    });
  });
});
