/**
 * Tests for Server app creation and routes
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createApp } from '../app.js';
import type { Config } from '@one/core';

// Mock the @one/core module
vi.mock('@one/core', () => ({
    ModelRouter: vi.fn().mockImplementation(() => ({
        getProvider: vi.fn().mockReturnValue({
            name: 'openai',
            chatCompletion: vi.fn().mockResolvedValue({
                id: 'chatcmpl-test',
                object: 'chat.completion',
                created: 1234567890,
                model: 'gpt-4',
                choices: [{
                    index: 0,
                    message: { role: 'assistant', content: 'Hello!' },
                    finish_reason: 'stop',
                }],
                usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
            }),
            chatCompletionStream: vi.fn().mockImplementation(async function* () {
                yield {
                    id: 'chatcmpl-test',
                    object: 'chat.completion.chunk',
                    created: 1234567890,
                    model: 'gpt-4',
                    choices: [{
                        index: 0,
                        delta: { content: 'Hello!' },
                        finish_reason: 'stop',
                    }],
                };
            }),
            listModels: vi.fn().mockResolvedValue([
                { id: 'gpt-4', object: 'model', created: 1234567890, owned_by: 'openai' },
            ]),
        }),
        getAvailableProviders: vi.fn().mockReturnValue(['openai', 'anthropic']),
        hasProvider: vi.fn().mockReturnValue(true),
    })),
    loadConfig: vi.fn().mockReturnValue({}),
}));

describe('createApp', () => {
    const mockConfig: Config = {
        apiKey: 'test-api-key',
        port: 3000,
        openai: { apiKey: 'sk-test' },
    };

    describe('app creation', () => {
        it('should create a Fastify app', async () => {
            const app = await createApp(mockConfig);
            expect(app).toBeDefined();
            await app.close();
        });
    });

    describe('health check', () => {
        it('should respond to /health', async () => {
            const app = await createApp(mockConfig);

            const response = await app.inject({
                method: 'GET',
                url: '/health',
            });

            expect(response.statusCode).toBe(200);
            expect(JSON.parse(response.payload)).toEqual({ status: 'ok' });

            await app.close();
        });
    });

    describe('API info', () => {
        it('should respond to /v1', async () => {
            const app = await createApp(mockConfig);

            const response = await app.inject({
                method: 'GET',
                url: '/v1',
            });

            expect(response.statusCode).toBe(200);
            const payload = JSON.parse(response.payload);
            expect(payload.name).toBe('One API');
            expect(payload.version).toBe('0.1.0');
            expect(payload.endpoints).toBeDefined();

            await app.close();
        });
    });
});
