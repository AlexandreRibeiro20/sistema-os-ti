import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'stdout', level: 'info' },
        { emit: 'stdout', level: 'warn' },
        { emit: 'stdout', level: 'error' },
      ],
      errorFormat: 'pretty',
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('✅ Conexão com o banco de dados estabelecida');
    } catch (error) {
      this.logger.error('❌ Erro ao conectar ao banco de dados', error);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('🔌 Conexão com o banco de dados encerrada');
  }

  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CleanDatabase não permitido em produção!');
    }
    const tablenames = await this.$queryRaw<Array<{ Tables_in_db: string }>>`
      SHOW TABLES
    `;
    for (const { Tables_in_db: name } of tablenames) {
      await this.$executeRawUnsafe(`TRUNCATE TABLE \`${name}\``);
    }
  }
}
