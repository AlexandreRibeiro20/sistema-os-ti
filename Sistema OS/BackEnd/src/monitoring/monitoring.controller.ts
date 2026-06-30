import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { Public } from '../common/decorators/public.decorator';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

@ApiTags('monitoring')
@Controller('monitoring')
export class MonitoringController {
  constructor(private prisma: PrismaService) {}

  @Get('metrics')
  @Public()
  @ApiOperation({ summary: 'Métricas operacionais do sistema' })
  async getMetrics() {
    const [dbStatus, onlineUsers, totalChamados, totalEquipamentos, uploadsSize] =
      await Promise.all([
        this.checkDbConnection(),
        this.countOnlineUsers(),
        this.countChamados(),
        this.countEquipamentos(),
        this.measureUploads(),
      ]);

    const cpuCores = os.cpus().length;
    const cpuLoad = os.loadavg();
    const totalMB = Math.round(os.totalmem() / 1024 / 1024);
    const freeMB = Math.round(os.freemem() / 1024 / 1024);
    const heapUsed = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    const rss = Math.round(process.memoryUsage().rss / 1024 / 1024);

    return {
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      cpu: {
        cores: cpuCores,
        load1m: cpuLoad[0],
        load5m: cpuLoad[1],
        load15m: cpuLoad[2],
      },
      memory: {
        totalMB,
        freeMB,
        usedMB: totalMB - freeMB,
        heapUsedMB: heapUsed,
        rssMB: rss,
      },
      database: dbStatus,
      application: {
        environment: process.env.NODE_ENV || 'development',
        version: process.env.npm_package_version || '1.0.0',
        usersOnline: onlineUsers,
        chamados: totalChamados,
        equipamentos: totalEquipamentos,
      },
      uploads: uploadsSize,
    };
  }

  private async checkDbConnection() {
    try {
      const start = Date.now();
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'connected', latency: `${Date.now() - start}ms` };
    } catch {
      return { status: 'disconnected' };
    }
  }

  private async countOnlineUsers() {
    try {
      const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
      const result = await this.prisma.$queryRaw`
        SELECT COUNT(DISTINCT user_id) as count FROM refresh_tokens
        WHERE expires_at > NOW() AND created_at > ${fiveMinAgo}
      `;
      return Number((result as any[])[0]?.count || 0);
    } catch {
      return 0;
    }
  }

  private async countChamados() {
    try {
      return await this.prisma.chamado.count();
    } catch {
      return 0;
    }
  }

  private async countEquipamentos() {
    try {
      return await this.prisma.equipamento.count();
    } catch {
      return 0;
    }
  }

  private async measureUploads() {
    try {
      const uploadDir = path.resolve(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) return { status: 'unavailable', sizeMB: 0 };
      let totalSize = 0;
      const walkDir = (dir: string) => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) walkDir(full);
          else if (entry.isFile()) totalSize += fs.statSync(full).size;
        }
      };
      walkDir(uploadDir);
      return { status: 'ok', sizeMB: Math.round((totalSize / 1024 / 1024) * 100) / 100 };
    } catch {
      return { status: 'error', sizeMB: 0 };
    }
  }
}
