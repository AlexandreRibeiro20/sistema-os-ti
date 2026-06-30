import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import * as helmet from 'helmet';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { WinstonLoggerService } from './logger/logger.service';
import { TransformInterceptor } from './interceptors/transform.interceptor';
import { mkdirSync, existsSync } from 'fs';

async function bootstrap() {
  const logDir = join(__dirname, '..', 'logs');
  if (!existsSync(logDir)) mkdirSync(logDir, { recursive: true });

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const winstonLogger = app.get(WinstonLoggerService);
  winstonLogger.setContext('Bootstrap');
  app.useLogger(winstonLogger);

  // Habilita serving de arquivos estáticos da pasta uploads
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads',
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');

  // ─── SEGURANÇA ──────────────────────────────────────────────
  app.use(helmet.default());

  // ─── CORS ───────────────────────────────────────────────────
  const corsOrigins = configService.get<string>('CORS_ORIGIN', '*');
  app.enableCors({
    origin: corsOrigins.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
  });

  // ─── API PREFIX ─────────────────────────────────────────────
  app.setGlobalPrefix(apiPrefix);

  // ─── VERSIONAMENTO ──────────────────────────────────────────
  app.enableVersioning({ type: VersioningType.URI });

  // ─── VALIDAÇÃO GLOBAL ───────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ─── INTERCEPTORS GLOBAIS ───────────────────────────────────
  app.useGlobalInterceptors(new TransformInterceptor());

  // ─── SWAGGER ────────────────────────────────────────────────
  if (nodeEnv !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('OS-TI Prefeitura Municipal - API')
      .setDescription(
        `## Sistema de Ordem de Serviço de TI\n\nAPI REST Enterprise para gerenciamento de chamados técnicos, equipamentos e usuários da Prefeitura Municipal.\n\n### Autenticação\nUtilize o endpoint **/api/v1/auth/login** para obter o token JWT e clique em **Authorize** para autenticar.`,
      )
      .setVersion('1.0.0')
      .setContact('TI Prefeitura Municipal', '', 'ti@prefeitura.gov.br')
      .setLicense('Proprietary', '')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
        'JWT-Auth',
      )
      .addTag('auth', 'Autenticação e controle de sessão')
      .addTag('users', 'Gerenciamento de usuários')
      .addTag('roles', 'Perfis de acesso')
      .addTag('permissions', 'Permissões do sistema')
      .addTag('departamentos', 'Departamentos e secretarias')
      .addTag('chamados', 'Ordens de Serviço (chamados técnicos)')
      .addTag('comentarios', 'Comentários e histórico dos chamados')
      .addTag('equipamentos', 'Patrimônio e equipamentos de TI')
      .addTag('uploads', 'Upload de arquivos e anexos')
      .addTag('dashboard', 'Métricas e indicadores')
      .addTag('relatorios', 'Relatórios gerenciais')
      .addTag('notifications', 'Notificações do sistema')
      .addTag('health', 'Health check do sistema')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
      customSiteTitle: 'OS-TI API Docs',
    });
  }

  // ─── GRACEFUL SHUTDOWN ──────────────────────────────────────
  app.enableShutdownHooks();

  await app.listen(port);

  console.log(`\n🚀 ========================================`);
  console.log(`   OS-TI PREFEITURA MUNICIPAL - BACKEND`);
  console.log(`==========================================`);
  console.log(`🌐 Servidor: http://localhost:${port}`);
  console.log(`📡 API:      http://localhost:${port}/${apiPrefix}`);
  if (nodeEnv !== 'production') {
    console.log(`📖 Swagger:  http://localhost:${port}/docs`);
  }
  console.log(`🔧 Ambiente: ${nodeEnv.toUpperCase()}`);
  console.log(`==========================================\n`);
}

bootstrap();
