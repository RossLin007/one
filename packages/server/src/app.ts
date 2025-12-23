/**
 * One API Server - Fastify Application
 */

import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { ModelRouter, Config } from '@one/core';

import { registerChatRoutes } from './routes/chat.js';
import { registerModelsRoutes } from './routes/models.js';
import { registerEmbeddingsRoutes } from './routes/embeddings.js';
import { authMiddleware } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import { KeyManager } from './services/key-manager.js';

declare module 'fastify' {
    interface FastifyInstance {
        router: ModelRouter;
        config: Config;
        keyManager: KeyManager;
    }
}

export async function createApp(config: Config): Promise<FastifyInstance> {
    const app = Fastify({
        logger: true,
    });

    // Register CORS
    await app.register(cors, {
        origin: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    });

    // Register Rate Limit
    await app.register(import('@fastify/rate-limit'), {
        max: 60, // default 60 requests
        timeWindow: '1 minute',
    });

    // Register Swagger (OpenAPI specification)
    await app.register(swagger, {
        openapi: {
            info: {
                title: 'One API',
                description: '统一 AI API 聚合服务 - OpenAI 兼容接口。\n\n支持多个 AI 提供商 (OpenAI, Anthropic, Gemini, DeepSeek, Qwen, GLM, Kimi)。\n\n## 特性\n- 🔀 统一接口 - 兼容 OpenAI API 格式\n- 🧠 思考模式 - 支持 DeepSeek R1, Claude 3.7+, Gemini 2.5\n- 🛠️ 函数调用 - 统一的 Tool Use 支持\n- 🚀 流式响应 - SSE 实时输出\n- 🖼️ 多模态 - 图片、文件、音频支持',
                version: '0.1.0',
                contact: {
                    name: 'One API Contributors',
                    url: 'https://github.com/one-api/one',
                },
                license: {
                    name: 'MIT',
                    url: 'https://opensource.org/licenses/MIT',
                },
            },
            servers: [
                { url: 'http://localhost:3000', description: '本地开发服务器' },
            ],
            components: {
                securitySchemes: {
                    BearerAuth: {
                        type: 'http',
                        scheme: 'bearer',
                        description: '使用 API Key 进行认证',
                    },
                },
            },
            security: [{ BearerAuth: [] }],
            tags: [
                { name: 'Chat', description: '聊天补全相关接口' },
                { name: 'Models', description: '模型管理接口' },
                { name: 'Embeddings', description: '文本嵌入接口' },
            ],
        },
    });

    // Register Swagger UI
    await app.register(swaggerUi, {
        routePrefix: '/docs',
        uiConfig: {
            docExpansion: 'list',
            deepLinking: true,
        },
        staticCSP: true,
    });

    // Initialize key manager
    const keyManager = new KeyManager(config.apiKey);
    app.decorate('keyManager', keyManager);

    // Initialize model router and decorate app
    const router = new ModelRouter(config);
    app.decorate('router', router);
    app.decorate('config', config);

    // Register auth middleware
    app.addHook('preHandler', authMiddleware(keyManager));

    // Register error handler
    app.setErrorHandler(errorHandler);

    // Health check
    app.get('/health', {
        schema: {
            description: '健康检查',
            tags: ['System'],
            security: [],
            response: {
                200: {
                    type: 'object',
                    properties: {
                        status: { type: 'string' },
                    },
                },
            },
        },
    }, async () => ({ status: 'ok' }));

    // API info
    app.get('/v1', {
        schema: {
            description: 'API 信息',
            tags: ['System'],
            security: [],
            response: {
                200: {
                    type: 'object',
                    properties: {
                        name: { type: 'string' },
                        version: { type: 'string' },
                        description: { type: 'string' },
                        endpoints: { type: 'object' },
                        providers: { type: 'array', items: { type: 'string' } },
                    },
                },
            },
        },
    }, async () => ({
        name: 'One API',
        version: '0.1.0',
        description: 'Unified AI API Gateway - OpenAI Compatible',
        endpoints: {
            chat: 'POST /v1/chat/completions',
            models: 'GET /v1/models',
            embeddings: 'POST /v1/embeddings',
            docs: 'GET /docs',
        },
        providers: router.getAvailableProviders(),
    }));

    // Register routes
    await registerChatRoutes(app);
    await registerModelsRoutes(app);
    await registerEmbeddingsRoutes(app);

    return app;
}
