import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger('Monitoring');

  constructor(private prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_30_MINUTES)
  async checkDiskSpace() {
    try {
      const disk = fs.statfsSync('/');
      const freeGB = (disk.bfree * disk.bsize) / 1024 / 1024 / 1024;
      const totalGB = (disk.blocks * disk.bsize) / 1024 / 1024 / 1024;
      const pct = ((totalGB - freeGB) / totalGB) * 100;

      if (freeGB < 1) {
        this.logger.error(
          `[ALERTA] Espaço em disco crítico: ${freeGB.toFixed(2)}GB livre (${pct.toFixed(1)}% usado)`,
        );
      } else if (freeGB < 5) {
        this.logger.warn(
          `[ALERTA] Espaço em disco baixo: ${freeGB.toFixed(2)}GB livre (${pct.toFixed(1)}% usado)`,
        );
      }
    } catch {
      // platform may not support statfs
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async checkDatabase() {
    try {
      const start = Date.now();
      await this.prisma.$queryRaw`SELECT 1`;
      const latency = Date.now() - start;
      if (latency > 1000) {
        this.logger.warn(`[ALERTA] Latência do banco alta: ${latency}ms`);
      }
    } catch (err) {
      this.logger.error(`[ALERTA] Banco de dados indisponível: ${err.message}`);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async checkMemory() {
    const heapUsed = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    const heapTotal = Math.round(process.memoryUsage().heapTotal / 1024 / 1024);
    const freeMem = Math.round(os.freemem() / 1024 / 1024);

    if (heapUsed > 512) {
      this.logger.warn(`[ALERTA] Memória heap alta: ${heapUsed}MB / ${heapTotal}MB`);
    }
    if (freeMem < 256) {
      this.logger.warn(`[ALERTA] Memória RAM livre baixa: ${freeMem}MB`);
    }
  }
}
