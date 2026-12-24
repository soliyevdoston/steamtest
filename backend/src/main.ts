import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import * as express from 'express';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import * as fs from 'fs';
import * as path from 'path';

async function bootstrap() {
  const jwtSecret = String(process.env.JWT_SECRET || '').trim();
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET kamida 32 belgidan iborat bo\'lishi kerak');
  }

  const app = await NestFactory.create(AppModule);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ limit: '5mb', extended: true }));

  const corsOriginsRaw = String(process.env.CORS_ORIGINS || '').trim();
  const corsOrigins = corsOriginsRaw
    ? corsOriginsRaw.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  const isProd = process.env.NODE_ENV === 'production';
  const devDefaults = ['http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000'];
  const allowedOrigins = corsOrigins.length ? corsOrigins : devDefaults;

  app.enableCors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
      cb(new Error(`Origin ${origin} ruxsat etilmagan`), false);
    },
    credentials: true,
  });

  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: false }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  const config = new DocumentBuilder()
    .setTitle('SteamTest API')
    .setDescription('SteamTest platformasi REST API')
    .setVersion('1.0')
    .addTag('Health')
    .addTag('Auth')
    .addTag('Admin')
    .addTag('Groups')
    .addTag('Tests')
    .addTag('Student')
    .addTag('Results')
    .addTag('Retake')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' }, 'bearer')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, { swaggerOptions: { persistAuthorization: true } });

  const port = process.env.PORT || 5001;
  await app.listen(port);

  // AI processing (PDF parsing) can take up to 5 minutes — extend default HTTP timeouts
  const httpServer = app.getHttpServer();
  httpServer.setTimeout(300000);        // 5 min socket timeout
  httpServer.keepAliveTimeout = 305000; // slightly longer than socket timeout
  httpServer.headersTimeout  = 310000;

  console.log(`🚀 SteamTest server: http://localhost:${port}`);
  console.log(`📖 Swagger: http://localhost:${port}/api/docs`);
}
bootstrap();
