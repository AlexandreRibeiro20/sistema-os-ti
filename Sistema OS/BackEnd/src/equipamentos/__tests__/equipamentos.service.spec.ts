import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { EquipamentosService } from '../equipamentos.service';
import { PrismaService } from '../../prisma/prisma.service';
import { createMockPrisma, mockEquipamento } from '../../prisma/__tests__/prisma-mock.factory';

describe('EquipamentosService', () => {
  let service: EquipamentosService;
  let prisma: ReturnType<typeof createMockPrisma>;

  beforeEach(async () => {
    prisma = createMockPrisma();

    const module: TestingModule = await Test.createTestingModule({
      providers: [EquipamentosService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<EquipamentosService>(EquipamentosService);
  });

  describe('create', () => {
    const createDto = {
      patrimonio: 'PAT-002',
      serial: 'SN-002',
      tipo: 'NOTEBOOK' as any,
      marca: 'Lenovo',
      modelo: 'ThinkPad T14',
      especificacoes: 'i7, 16GB, SSD 512GB',
      dataAquisicao: '2024-01-15',
      garantiaAte: '2027-01-15',
      status: 'ATIVO' as any,
      departamentoId: 'dept-001',
    };

    it('deve criar equipamento com dados válidos', async () => {
      (prisma.equipamento.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.equipamento.create as jest.Mock).mockResolvedValue(mockEquipamento);

      const result = await service.create(createDto);

      expect(result).toBeDefined();
    });

    it('deve rejeitar patrimônio duplicado', async () => {
      (prisma.equipamento.findFirst as jest.Mock).mockResolvedValue(mockEquipamento);

      await expect(service.create(createDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('deve retornar lista paginada', async () => {
      (prisma.$transaction as jest.Mock).mockResolvedValue([[mockEquipamento], 1]);

      const result = await service.findAll({} as any);

      expect(result.data).toHaveLength(1);
    });
  });

  describe('findOne', () => {
    it('deve retornar equipamento por ID', async () => {
      (prisma.equipamento.findFirst as jest.Mock).mockResolvedValue(mockEquipamento);

      const result = await service.findOne(mockEquipamento.id);

      expect(result.id).toBe(mockEquipamento.id);
    });

    it('deve lançar NotFoundException se não existir', async () => {
      (prisma.equipamento.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne('inexistente')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('deve atualizar equipamento', async () => {
      (prisma.equipamento.findFirst as jest.Mock).mockResolvedValue(mockEquipamento);
      (prisma.equipamento.update as jest.Mock).mockResolvedValue({
        ...mockEquipamento,
        marca: 'HP',
      });

      const result = await service.update(mockEquipamento.id, { marca: 'HP' });

      expect(result).toBeDefined();
    });
  });

  describe('remove', () => {
    it('deve fazer soft delete', async () => {
      (prisma.equipamento.findFirst as jest.Mock).mockResolvedValue(mockEquipamento);
      (prisma.equipamento.update as jest.Mock).mockResolvedValue({});

      const result = await service.remove(mockEquipamento.id);

      expect(result.message).toContain('sucesso');
    });
  });
});
