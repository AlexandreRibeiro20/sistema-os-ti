import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from '../health.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { createMockPrisma } from '../../prisma/__tests__/prisma-mock.factory';

describe('HealthController', () => {
  let controller: HealthController;
  let prisma: ReturnType<typeof createMockPrisma>;

  beforeEach(async () => {
    prisma = createMockPrisma();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  describe('check', () => {
    it('deve retornar healthcheck com status ok quando banco responde', async () => {
      (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ 1: 1 }]);

      const result = await controller.check();

      expect(result.status).toBe('ok');
      expect(result.checks.database).toBeDefined();
      expect(result.checks.memory).toBeDefined();
      expect(result.uptime).toBeGreaterThanOrEqual(0);
    });

    it('deve reportar database como error quando banco falha', async () => {
      (prisma.$queryRaw as jest.Mock).mockRejectedValue(new Error('Connection refused'));

      const result = await controller.check();

      expect(result.checks.database.status).toBe('error');
      expect(result.checks.database.message).toBeDefined();
    });
  });
});
