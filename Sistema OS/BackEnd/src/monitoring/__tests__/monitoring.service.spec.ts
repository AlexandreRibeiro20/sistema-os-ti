import { Test, TestingModule } from '@nestjs/testing';
import { MonitoringService } from '../monitoring.service';
import { PrismaService } from '../../prisma/prisma.service';
import { createMockPrisma } from '../../prisma/__tests__/prisma-mock.factory';

describe('MonitoringService', () => {
  let service: MonitoringService;
  let prisma: ReturnType<typeof createMockPrisma>;

  beforeEach(async () => {
    prisma = createMockPrisma();

    const module: TestingModule = await Test.createTestingModule({
      providers: [MonitoringService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<MonitoringService>(MonitoringService);
  });

  describe('checkDatabase', () => {
    it('não deve alertar com latência normal', async () => {
      (prisma.$queryRaw as jest.Mock).mockResolvedValue([{ 1: 1 }]);
      const loggerWarn = jest.spyOn(service['logger'], 'warn');

      await service.checkDatabase();

      expect(loggerWarn).not.toHaveBeenCalled();
    });

    it('deve alertar com latência alta', async () => {
      // Simula latência > 1000ms
      (prisma.$queryRaw as jest.Mock).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve([{ 1: 1 }]), 1100)),
      );
      const loggerWarn = jest.spyOn(service['logger'], 'warn');

      await service.checkDatabase();

      expect(loggerWarn).toHaveBeenCalled();
    });

    it('deve alertar quando banco estiver indisponível', async () => {
      (prisma.$queryRaw as jest.Mock).mockRejectedValue(new Error('ECONNREFUSED'));
      const loggerError = jest.spyOn(service['logger'], 'error');

      await service.checkDatabase();

      expect(loggerError).toHaveBeenCalled();
    });
  });
});
