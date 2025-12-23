/**
 * Integration tests for Dynamic Model Configuration
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { loadConfig } from '../config.js';
import { ModelRouter } from '../router.js';
import { GenericProvider } from '../providers/generic.js';

// Mock fs to avoid writing to disk
vi.mock('fs', async () => {
    const actual = await vi.importActual<typeof import('fs')>('fs');
    return {
        ...actual,
        existsSync: vi.fn(),
        readFileSync: vi.fn(),
    };
});

// Mock environment variables
const originalEnv = process.env;

describe('Dynamic Configuration', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        process.env = { ...originalEnv };
        process.env.API_KEY = 'test-key';
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    describe('Config Loader', () => {
        it('should load Generic providers from models.json', () => {
            const modelsConfig = {
                providers: [
                    {
                        name: 'custom-provider',
                        baseUrl: 'https://custom.api/v1',
                        apiKey: 'custom-key',
                        models: ['custom-model-1'],
                    },
                ],
            };

            vi.mocked(fs.existsSync).mockReturnValue(true);
            vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify(modelsConfig));

            const config = loadConfig();

            expect(config.generic).toBeDefined();
            expect(config.generic).toHaveLength(1);
            expect(config.generic![0].name).toBe('custom-provider');
            expect(config.generic![0].models).toContain('custom-model-1');
        });

        it('should resolve environment variables in apiKey using $ prefix', () => {
            process.env.MY_SECRET_KEY = 'secret-123';
            const modelsConfig = {
                providers: [
                    {
                        name: 'env-provider',
                        apiKey: '$MY_SECRET_KEY',
                        models: ['env-model'],
                    },
                ],
            };

            vi.mocked(fs.existsSync).mockReturnValue(true);
            vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify(modelsConfig));

            const config = loadConfig();

            expect(config.generic![0].apiKey).toBe('secret-123');
        });

        it('should merge model overrides for standard providers', () => {
            process.env.OPENAI_API_KEY = 'sk-test';
            const modelsConfig = {
                openai: {
                    models: ['gpt-4-custom'],
                },
            };

            vi.mocked(fs.existsSync).mockReturnValue(true);
            vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify(modelsConfig));

            const config = loadConfig();

            expect(config.openai).toBeDefined();
            expect(config.openai!.models).toContain('gpt-4-custom');
        });
    });

    describe('Model Router with Dynamic Providers', () => {
        it('should initialize GenericProvider from config', () => {
            const config = {
                apiKey: 'test',
                generic: [
                    {
                        name: 'custom-gpt',
                        apiKey: 'sk-custom',
                        baseUrl: 'https://custom.api/v1',
                        models: ['gpt-custom'],
                    },
                ],
            };

            const router = new ModelRouter(config);
            const provider = router.getProviderByName('custom-gpt');

            expect(provider).toBeInstanceOf(GenericProvider);
            expect(provider?.name).toBe('custom-gpt');
            expect(provider?.supportsModel('gpt-custom')).toBe(true);
        });

        it('should route requests to dynamic provider based on supported models', () => {
            const config = {
                apiKey: 'test',
                generic: [
                    {
                        name: 'local-llm',
                        apiKey: 'none',
                        baseUrl: 'http://localhost:11434/v1',
                        models: ['llama3'],
                    },
                ],
            };

            const router = new ModelRouter(config);
            const provider = router.getProvider('llama3');

            expect(provider).toBeInstanceOf(GenericProvider);
            expect(provider.name).toBe('local-llm');
        });

        it('should fallback to GenericProvider directly if it catches all models', async () => {
            const config = {
                apiKey: 'test',
                generic: [
                    {
                        name: 'catch-all',
                        apiKey: 'none',
                        // No models defined -> catch-all
                    },
                ],
            };

            const router = new ModelRouter(config);
            // 'unknown-model' is not in DEFAULT_ROUTES prefix list
            const provider = router.getProvider('unknown-model');

            expect(provider).toBeInstanceOf(GenericProvider);
            expect(provider.name).toBe('catch-all');
        });

        it('should prioritize explicit model support over prefixes', () => {
            const config = {
                apiKey: 'test',
                openai: { apiKey: 'sk-openai' }, // Supports gpt-*
                generic: [
                    {
                        name: 'special-gpt',
                        apiKey: 'sk-special',
                        models: ['gpt-4-special'], // Explicitly supports this one
                    },
                ],
            };

            const router = new ModelRouter(config);

            // Standard prefix match
            const p1 = router.getProvider('gpt-4');
            expect(p1.name).toBe('openai');

            // Explicit match override
            const p2 = router.getProvider('gpt-4-special');
            expect(p2.name).toBe('special-gpt');
        });
    });
});
