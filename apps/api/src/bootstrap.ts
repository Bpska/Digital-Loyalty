import { parseByteRange } from './common/http/byte-range';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import fastifyCookie, { type FastifyCookieOptions } from '@fastify/cookie';
import fastifyHelmet, { type FastifyHelmetOptions } from '@fastify/helmet';
import type { FastifyPluginAsync, onRequestAsyncHookHandler } from 'fastify';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { isPrivateHotelUploadPath } from './common/http/private-upload-path';
import { attachRequestContext } from './common/http/request-context.hook';
import { registerCsrfProtection } from './common/http/csrf.hook';
import { registerHttpCacheHeaders } from './common/http/http-cache.hook';
import { registerBackpressureProtection } from './common/http/backpressure.hook';
import { registerHttpCompression } from './common/http/compression.hook';
import { registerOtelTracing } from './common/telemetry/otel-tracing.hook';
import type { ContextualRequest } from './common/http/request-context';
import type { Environment } from './config/environment';
import { HttpTelemetryService } from './modules/system-health/http-telemetry.service';

export async function createApplication(): Promise<NestFastifyApplication> {
  const parsedHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
  const trustProxy = Number.isInteger(parsedHops) && parsedHops >= 0 ? parsedHops : 1;
  const requestTimeoutMs = Math.max(5_000, Number(process.env.API_REQUEST_TIMEOUT_MS ?? 30_000));
  const adapter = new FastifyAdapter({
    bodyLimit: 52_428_800, // 50MB limit to support image uploads & branch profile media
    trustProxy,
    requestIdHeader: 'x-request-id',
    connectionTimeout: 30_000,
    requestTimeout: requestTimeoutMs,
    keepAliveTimeout: 65_000,
  });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    bufferLogs: true,
    rawBody: true,
  });
  app.useLogger(app.get(Logger));
  const isProd = process.env.NODE_ENV === 'production';
  const cookieDomain = process.env.COOKIE_DOMAIN?.trim() || (isProd ? '.heylane.in' : undefined);
  await app.register(fastifyCookie as unknown as FastifyPluginAsync<FastifyCookieOptions>, {
    ...(process.env.COOKIE_SECRET ? { secret: process.env.COOKIE_SECRET } : {}),
    parseOptions: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      path: '/',
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    },
  });
  await app.register(fastifyHelmet as unknown as FastifyPluginAsync<FastifyHelmetOptions>, {
    contentSecurityPolicy: isProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            baseUri: ["'self'"],
            frameAncestors: ["'none'"],
            objectSrc: ["'none'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
            connectSrc: ["'self'", 'https:'],
            fontSrc: ["'self'", 'data:', 'https:'],
            upgradeInsecureRequests: [],
          },
        }
      : false,
    hsts: isProd ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });
  const uploadsDir = join(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }
  const uploadRoots = [
    resolve(uploadsDir),
    resolve(join(process.cwd(), 'apps', 'api', 'uploads')),
    resolve(join(process.cwd(), '..', '..', 'uploads')),
  ];
  const uploadMimeTypes: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.gif': 'image/gif',
    '.mp4': 'video/mp4',
    '.mov': 'video/quicktime',
    '.avi': 'video/x-msvideo',
    '.webm': 'video/webm',
  };
  const config = app.get(ConfigService<Environment, true>);
  const jwtService = app.get(JwtService);
  const fastifyInstance = app.getHttpAdapter().getInstance();
  fastifyInstance.route({
    method: ['GET', 'HEAD'],
    url: '/uploads/*',
    handler: async (req, reply) => {
      const rawUrl = req.raw.url || '';
      const qIdx = rawUrl.indexOf('?');
      const cleanPath = (qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx)).replace(/^\/uploads\/+/, '');
      let relPath = '';
      try {
        relPath = decodeURIComponent(cleanPath);
      } catch {
        return reply.code(400).send({ message: 'Invalid upload path' });
      }
      if (!relPath || relPath.includes('\0') || relPath.includes('..') || relPath.toLowerCase().endsWith('.svg')) {
        return reply.code(403).send({ message: 'Forbidden' });
      }
      if (isPrivateHotelUploadPath(relPath)) {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        if (!token) {
          return reply.code(401).send({ message: 'Authentication required for hotel media' });
        }
        try {
          await jwtService.verifyAsync(token, {
            secret: config.get('JWT_ACCESS_SECRET', { infer: true }),
          });
        } catch {
          return reply.code(401).send({ message: 'Invalid or expired token for hotel media' });
        }
      }
      for (const root of uploadRoots) {
        const candidate = resolve(root, relPath);
        if (!candidate.startsWith(root + sep)) continue;
        try {
          const st = statSync(candidate);
          if (st.isFile()) {
            const mime = uploadMimeTypes[extname(candidate).toLowerCase()] || 'application/octet-stream';
            void reply
              .header('Content-Type', mime)
              .header('Content-Length', st.size)
              .header('Accept-Ranges', 'bytes')
              .header('Cache-Control', 'public, max-age=86400')
              .header('Cross-Origin-Resource-Policy', 'cross-origin');
            if (req.method === 'HEAD') {
              return reply.code(200).send();
            }
            const range = parseByteRange(req.headers.range, st.size);
            if (range === false) return reply.code(416).header('Content-Range', `bytes */${st.size}`).removeHeader('Content-Length').send();
            if (range) {
              return reply.code(206)
                .header('Content-Range', `bytes ${range.start}-${range.end}/${st.size}`)
                .header('Content-Length', range.end - range.start + 1)
                .send(createReadStream(candidate, range));
            }
            return reply.send(createReadStream(candidate));
          }
        } catch {
          // Try next root
        }
      }
      return reply.code(404).send({ message: 'Uploaded file not found' });
    },
  });
  app.getHttpAdapter().getInstance().addHook(
    'onRequest',
    attachRequestContext as unknown as onRequestAsyncHookHandler,
  );
  // Enforce HTTPS behind TLS-terminating proxies in production (health probes exempt).
  if (isProd && process.env.FORCE_HTTPS !== 'false') {
    fastifyInstance.addHook('onRequest', async (req, reply) => {
      const path = req.url.split('?')[0] ?? '';
      if (path.startsWith('/api/v1/health')) return;
      const proto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0]?.trim().toLowerCase();
      if (proto === 'http') {
        const host = String(req.headers.host ?? '');
        if (req.method === 'GET' || req.method === 'HEAD') {
          return reply.code(301).redirect(`https://${host}${req.url}`);
        }
        return reply.code(426).send({ error: { code: 'HTTPS_REQUIRED', message: 'HTTPS is required' } });
      }
    });
  }
  registerOtelTracing(fastifyInstance);
  registerBackpressureProtection(fastifyInstance);
  registerCsrfProtection(fastifyInstance);
  registerHttpCacheHeaders(fastifyInstance);
  registerHttpCompression(fastifyInstance);
  const httpTelemetry = app.get(HttpTelemetryService);
  fastifyInstance.addHook('onRoute', (routeOptions) => {
    const methods = Array.isArray(routeOptions.method) ? routeOptions.method : [routeOptions.method];
    for (const m of methods) {
      httpTelemetry.registerRoute(String(m), String(routeOptions.url));
    }
  });
  fastifyInstance.addHook('onResponse', (req, reply, done) => {
    const routeUrl = (req as unknown as { routeOptions?: { url?: string } }).routeOptions?.url;
    const isEdge = Boolean(req.headers['cf-ray'] || req.headers['x-edge-request-id']);
    const reqCtx = (req as unknown as ContextualRequest).context;
    httpTelemetry.record({
      method: req.method,
      routeTemplate: routeUrl || req.url,
      statusCode: reply.statusCode,
      durationMs: reply.elapsedTime,
      requestId: reqCtx?.requestId,
      isEdgeArrival: isEdge,
      timedOut: reply.statusCode === 504 || reply.statusCode === 408,
    });
    done();
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
  }));
  app.enableShutdownHooks();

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
          /^http:\/\/[a-z0-9-]+\.localhost(:\d+)?$/i.test(origin) ||
          origin.startsWith('http://192.168.') ||
          origin.startsWith('http://172.') ||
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
      'MCP-Protocol-Version',
      'Mcp-Session-Id',
      'Last-Event-ID',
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
      'X-CSRF-Token',
      'x-csrf-token',
      'traceparent',
      'tracestate',
      'Accept',
      'accept',
      'Origin',
      'origin',
    ],
    exposedHeaders: ['MCP-Protocol-Version', 'Mcp-Session-Id', 'X-CSRF-Token', 'ETag', 'x-trace-id', 'traceparent'],
  });

  if (isDev || process.env.ENABLE_SWAGGER === 'true') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Logisaar Platform API')
      .setDescription('Multi-tenant commerce, loyalty, and operations API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, { jsonDocumentUrl: 'api/docs/openapi.json' });
  }
  return app;
}
