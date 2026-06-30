import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { accessLogger } from '../logger/winston.config';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Health check do sistema' })
  async check() {
    const checks = {
      database: await this.checkDatabase(),
      storage: await this.checkStorage(),
      uploads: await this.checkUploads(),
      memory: this.checkMemory(),
    };

    const allOk = Object.values(checks).every((c) => c.status === 'ok');
    const degraded = Object.values(checks).some((c) => c.status === 'degraded');

    return {
      status: allOk ? 'ok' : degraded ? 'degraded' : 'error',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0',
      checks,
    };
  }

  private async checkDatabase() {
    try {
      const start = Date.now();
      await this.prisma.$queryRaw`SELECT 1`;
      const latency = Date.now() - start;
      return { status: 'ok', latency: `${latency}ms`, provider: 'MySQL (Prisma)' };
    } catch (err) {
      accessLogger.error(`Healthcheck DB failed: ${err.message}`);
      return { status: 'error', message: err.message };
    }
  }

  private async checkStorage() {
    try {
      const disk = fs.statfsSync('/');
      const freeGB = (disk.bfree * disk.bsize) / 1024 / 1024 / 1024;
      const totalGB = (disk.blocks * disk.bsize) / 1024 / 1024 / 1024;
      const pct = ((totalGB - freeGB) / totalGB) * 100;
      return {
        status: freeGB > 1 ? 'ok' : 'degraded',
        totalGB: Math.round(totalGB * 100) / 100,
        freeGB: Math.round(freeGB * 100) / 100,
        usedPct: Math.round(pct * 100) / 100,
      };
    } catch {
      return { status: 'ok', note: 'storage check unavailable on this platform' };
    }
  }

  private async checkUploads() {
    try {
      const uploadDir = path.resolve(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) {
        return { status: 'degraded', message: 'uploads directory does not exist' };
      }
      const files = fs.readdirSync(uploadDir);
      const stats = fs.statfsSync(uploadDir);
      const freeGB = (stats.bfree * stats.bsize) / 1024 / 1024 / 1024;
      return {
        status: 'ok',
        path: uploadDir,
        totalDirs: files.filter((f) => fs.statSync(path.join(uploadDir, f)).isDirectory()).length,
        freeGB: Math.round(freeGB * 100) / 100,
      };
    } catch (err) {
      return { status: 'error', message: err.message };
    }
  }

  private checkMemory() {
    const totalMB = Math.round(os.totalmem() / 1024 / 1024);
    const freeMB = Math.round(os.freemem() / 1024 / 1024);
    const usedMB = totalMB - freeMB;
    const pct = (usedMB / totalMB) * 100;
    const rss = Math.round(process.memoryUsage().rss / 1024 / 1024);
    const heapUsed = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    return {
      status: heapUsed < 512 ? 'ok' : heapUsed < 1024 ? 'degraded' : 'error',
      totalMB,
      usedMB,
      freeMB,
      usedPct: Math.round(pct * 100) / 100,
      process: { rssMB: rss, heapUsedMB: heapUsed },
    };
  }
}
