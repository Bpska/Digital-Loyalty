"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApplication = createApplication;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const platform_fastify_1 = require("@nestjs/platform-fastify");
const swagger_1 = require("@nestjs/swagger");
const cookie_1 = __importDefault(require("@fastify/cookie"));
const helmet_1 = __importDefault(require("@fastify/helmet"));
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const nestjs_pino_1 = require("nestjs-pino");
const app_module_1 = require("./app.module");
const request_context_hook_1 = require("./common/http/request-context.hook");
async function createApplication() {
    const adapter = new platform_fastify_1.FastifyAdapter({
        bodyLimit: 52_428_800, // 50MB limit to support image uploads & branch profile media
        trustProxy: true,
        requestIdHeader: 'x-request-id',
    });
    const app = await core_1.NestFactory.create(app_module_1.AppModule, adapter, {
        bufferLogs: true,
        rawBody: true,
    });
    app.useLogger(app.get(nestjs_pino_1.Logger));
    await app.register(cookie_1.default);
    await app.register(helmet_1.default, {
        contentSecurityPolicy: process.env.NODE_ENV === 'production',
        crossOriginResourcePolicy: { policy: 'cross-origin' },
    });
    const uploadsDir = (0, node_path_1.join)(process.cwd(), 'uploads');
    if (!(0, node_fs_1.existsSync)(uploadsDir)) {
        (0, node_fs_1.mkdirSync)(uploadsDir, { recursive: true });
    }
    const uploadRoots = [
        (0, node_path_1.resolve)(uploadsDir),
        (0, node_path_1.resolve)((0, node_path_1.join)(process.cwd(), '..', '..', 'uploads')),
    ];
    const uploadMimeTypes = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.avif': 'image/avif',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.mp4': 'video/mp4',
        '.mov': 'video/quicktime',
        '.avi': 'video/x-msvideo',
        '.webm': 'video/webm',
    };
    const fastifyInstance = app.getHttpAdapter().getInstance();
    fastifyInstance.route({
        method: ['GET', 'HEAD'],
        url: '/uploads/*',
        handler: (req, reply) => {
            const rawUrl = req.raw.url || '';
            const qIdx = rawUrl.indexOf('?');
            const cleanPath = (qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx)).replace(/^\/uploads\/+/, '');
            let relPath = '';
            try {
                relPath = decodeURIComponent(cleanPath);
            }
            catch {
                return reply.code(400).send({ message: 'Invalid upload path' });
            }
            if (!relPath || relPath.includes('\0') || relPath.includes('..')) {
                return reply.code(403).send({ message: 'Forbidden' });
            }
            for (const root of uploadRoots) {
                const candidate = (0, node_path_1.resolve)(root, relPath);
                if (!candidate.startsWith(root + node_path_1.sep))
                    continue;
                try {
                    const st = (0, node_fs_1.statSync)(candidate);
                    if (st.isFile()) {
                        const mime = uploadMimeTypes[(0, node_path_1.extname)(candidate).toLowerCase()] || 'application/octet-stream';
                        void reply
                            .header('Content-Type', mime)
                            .header('Content-Length', st.size)
                            .header('Cache-Control', 'public, max-age=86400')
                            .header('Cross-Origin-Resource-Policy', 'cross-origin');
                        if (req.method === 'HEAD') {
                            return reply.code(200).send();
                        }
                        return reply.send((0, node_fs_1.createReadStream)(candidate));
                    }
                }
                catch {
                    // Try next root
                }
            }
            return reply.code(404).send({ message: 'Uploaded file not found' });
        },
    });
    app.getHttpAdapter().getInstance().addHook('onRequest', request_context_hook_1.attachRequestContext);
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: false },
    }));
    app.enableShutdownHooks();
    const config = app.get((config_1.ConfigService));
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
            if (origins.includes(origin) ||
                origin === 'https://app.heylane.in' ||
                origin === 'https://api.heylane.in' ||
                origin.endsWith('.heylane.in') ||
                origin.endsWith('.heylane.com') ||
                (isDev && (origin.startsWith('http://localhost') ||
                    origin.startsWith('http://127.0.0.1') ||
                    origin.startsWith('http://192.168.') ||
                    origin.startsWith('http://172.') ||
                    origin.startsWith('http://10.')))) {
                callback(null, true);
            }
            else {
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
            'Accept',
            'accept',
            'Origin',
            'origin',
        ],
        exposedHeaders: ['MCP-Protocol-Version', 'Mcp-Session-Id'],
    });
    const swaggerConfig = new swagger_1.DocumentBuilder()
        .setTitle('Logisaar Platform API')
        .setDescription('Multi-tenant commerce, loyalty, and operations API')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, swaggerConfig);
    swagger_1.SwaggerModule.setup('api/docs', app, document, { jsonDocumentUrl: 'api/docs/openapi.json' });
    return app;
}
//# sourceMappingURL=bootstrap.js.map