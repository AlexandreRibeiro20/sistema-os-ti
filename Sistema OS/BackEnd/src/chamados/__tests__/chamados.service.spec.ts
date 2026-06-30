import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { ChamadosService } from '../chamados.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  createMockPrisma,
  mockUser,
  mockChamado,
} from '../../prisma/__tests__/prisma-mock.factory';

describe('ChamadosService', () => {
  let service: ChamadosService;
  let prisma: ReturnType<typeof createMockPrisma>;

  beforeEach(async () => {
    prisma = createMockPrisma();

    const module: TestingModule = await Test.createTestingModule({
      providers: [ChamadosService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ChamadosService>(ChamadosService);
  });

  describe('create', () => {
    const createDto = {
      titulo: 'Novo chamado',
      descricao: 'Descrição do problema',
      prioridade: 'MEDIA' as any,
      categoria: 'SOFTWARE' as any,
      departamentoId: 'dept-001',
    };

    it('deve criar chamado com dados válidos', async () => {
      (prisma.chamado.count as jest.Mock).mockResolvedValue(0);
      (prisma.chamado.create as jest.Mock).mockResolvedValue(mockChamado);
      (prisma.historicoChamado.create as jest.Mock).mockResolvedValue({});

      const result = await service.create(createDto, mockUser.id);

      expect(result.id).toBeDefined();
    });
  });

  describe('findAll', () => {
    it('deve retornar lista paginada', async () => {
      (prisma.$transaction as jest.Mock).mockResolvedValue([[mockChamado], 1]);

      const result = await service.findAll({} as any, mockUser.id, 'administrador');

      expect(result.data).toHaveLength(1);
    });
  });

  describe('findOne', () => {
    it('deve retornar chamado por ID', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue(mockChamado);

      const result = await service.findOne(mockChamado.id, mockUser.id, 'administrador');

      expect(result.id).toBe(mockChamado.id);
    });

    it('deve lançar NotFoundException se não existir', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne('inexistente', mockUser.id, 'administrador')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('deve negar acesso a usuário comum de outro chamado', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue({
        ...mockChamado,
        solicitanteId: 'other-user',
      });

      await expect(service.findOne(mockChamado.id, mockUser.id, 'usuario')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('update', () => {
    it('admin deve atualizar chamado', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue(mockChamado);
      (prisma.chamado.update as jest.Mock).mockResolvedValue({
        ...mockChamado,
        status: 'EM_ANDAMENTO',
      });
      (prisma.historicoChamado.createMany as jest.Mock).mockResolvedValue({ count: 1 });
      (prisma.$transaction as jest.Mock).mockImplementation(async (cb: any) => {
        if (typeof cb === 'function') return cb(prisma);
        return {};
      });

      const result = await service.update(
        mockChamado.id,
        { status: 'EM_ANDAMENTO' as any },
        mockUser.id,
        'administrador',
      );

      expect(result).toBeDefined();
    });

    it('usuário comum não pode editar', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue(mockChamado);

      await expect(
        service.update(mockChamado.id, { titulo: 'x' }, mockUser.id, 'usuario'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('admin deve remover chamado', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue(mockChamado);
      (prisma.chamado.update as jest.Mock).mockResolvedValue({});

      const result = await service.remove(mockChamado.id, mockUser.id, 'administrador');

      expect(result.message).toContain('sucesso');
    });

    it('não-admin não pode remover', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue(mockChamado);

      await expect(service.remove(mockChamado.id, mockUser.id, 'usuario')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('getHistorico', () => {
    it('deve retornar histórico', async () => {
      (prisma.chamado.findFirst as jest.Mock).mockResolvedValue(mockChamado);
      (prisma.historicoChamado.findMany as jest.Mock).mockResolvedValue([
        { id: 'h1', acao: 'CRIACAO' },
      ]);

      const result = await service.getHistorico(mockChamado.id);

      expect(result).toHaveLength(1);
    });
  });

  describe('getAnexos', () => {
    it('deve retornar anexos', async () => {
      (prisma.chamado.findUnique as jest.Mock).mockResolvedValue(mockChamado);
      (prisma.anexo.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'a1',
          nomeOriginal: 'doc.pdf',
          nomeArquivo: '123.pdf',
          mimeType: 'application/pdf',
          tamanho: 1024,
          caminho: 'uploads/chamados/123.pdf',
          createdAt: new Date(),
          usuario: { id: 'u1', nome: 'Admin', avatar: null },
        },
      ]);

      const result = await service.getAnexos(mockChamado.id);

      expect(result).toHaveLength(1);
      expect(result[0].filename).toBe('doc.pdf');
    });
  });
});
