import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import fastifyCookie, { type FastifyCookieOptions } from '@fastify/cookie';
import fastifyHelmet, { type FastifyHelmetOptions } from '@fastify/helmet';
import fastifyStatic from '@fastify/static';
import type { FastifyPluginAsync, onRequestAsyncHookHandler } from 'fastify';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { attachRequestContext } from './common/http/request-context.hook';
import type { Environment } from './config/environment';

export async function createApplication(): Promise<NestFastifyApplication> {
  const adapter = new FastifyAdapter({
    bodyLimit: 52_428_800, // 50MB limit to support image uploads & branch profile media
    trustProxy: true,
    requestIdHeader: 'x-request-id',
  });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    bufferLogs: true,
    rawBody: true,
  });
  app.useLogger(app.get(Logger));
  await app.register(fastifyCookie as unknown as FastifyPluginAsync<FastifyCookieOptions>);
  await app.register(fastifyHelmet as unknown as FastifyPluginAsync<FastifyHelmetOptions>, {
    contentSecurityPolicy: process.env.NODE_ENV === 'production',
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });
  const uploadsDir = join(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }
  await app.register(fastifyStatic as unknown as FastifyPluginAsync<Record<string, unknown>>, {
    root: uploadsDir,
    prefix: '/uploads/',
    decorateReply: false,
  });
  app.getHttpAdapter().getInstance().addHook(
    'onRequest',
    attachRequestContext as unknown as onRequestAsyncHookHandler,
  );
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
  }));
  app.enableShutdownHooks();

  const config = app.get(ConfigService<Environment, true>);
  const origins = config.get('CORS_ORIGINS', { infer: true })
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const isDev = process.env.NODE_ENV !== 'production';
  app.enableCors({
    origin: (origin, callback) => {
      // Allow non-browser requests (mobile native apps, curl, backend-to-backend)
      if (!origin) {
        callback(null, true);
        return;
      }
      if (
        origins.includes(origin) ||
        origin === 'https://app.heylane.in' ||
        origin === 'https://api.heylane.in' ||
        origin.endsWith('.heylane.in') ||
        origin.endsWith('.heylane.com') ||
        (isDev && (
          origin.startsWith('http://localhost') ||
          origin.startsWith('http://127.0.0.1') ||
          origin.startsWith('http://192.168.') ||
          origin.startsWith('http://10.')
        ))
      ) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`), false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Authorization',
      'authorization',
      'Content-Type',
      'content-type',
      'Idempotency-Key',
      'idempotency-key',
      'X-Request-Id',
      'x-request-id',
      'X-Device-Id',
      'x-device-id',
      'X-Platform',
      'x-platform',
      'Accept',
      'accept',
      'Origin',
      'origin',
    ],
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Logisaar Platform API')
    .setDescription('Multi-tenant commerce, loyalty, and operations API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, { jsonDocumentUrl: 'api/docs/openapi.json' });
  return app;
}
