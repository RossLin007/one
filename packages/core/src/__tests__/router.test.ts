/**
 * Tests for ModelRouter
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the providers to avoid importing actual SDK dependencies
vi.mock('../providers/openai.js', () => ({
    OpenAIProvider: vi.fn().mockImplementation(() => ({
        name: 'openai',
        supportedModels: ['gpt-4', 'gpt-3.5-turbo'],
        supportsModel: (model: string) => model.startsWith('gpt-'),
    })),
}));

vi.mock('../providers/anthropic.js', () => ({
    AnthropicProvider: vi.fn().mockImplementation(() => ({
        name: 'anthropic',
        supportedModels: ['claude-3-opus'],
        supportsModel: (model: string) => model.startsWith('claude-'),
    })),
}));

vi.mock('../providers/gemini.js', () => ({
    GeminiProvider: vi.fn().mockImplementation(() => ({
        name: 'gemini',
        supportedModels: ['gemini-pro'],
        supportsModel: (model: string) => model.startsWith('gemini-'),
    })),
}));

vi.mock('../providers/deepseek.js', () => ({
    DeepseekProvider: vi.fn().mockImplementation(() => ({
        name: 'deepseek',
        supportedModels: ['deepseek-chat'],
        supportsModel: (model: string) => model.startsWith('deepseek-'),
    })),
}));

vi.mock('../providers/qwen.js', () => ({
    QwenProvider: vi.fn().mockImplementation(() => ({
        name: 'qwen',
        supportedModels: ['qwen-turbo'],
        supportsModel: (model: string) => model.startsWith('qwen'),
    })),
}));

vi.mock('../providers/glm.js', () => ({
    GLMProvider: vi.fn().mockImplementation(() => ({
        name: 'glm',
        supportedModels: ['glm-4'],
        supportsModel: (model: string) => model.startsWith('glm-'),
    })),
}));

vi.mock('../providers/kimi.js', () => ({
    KimiProvider: vi.fn().mockImplementation(() => ({
        name: 'kimi',
        supportedModels: ['kimi-k2'],
        supportsModel: (model: string) => model.startsWith('kimi-') || model.startsWith('moonshot-'),
    })),
}));

import { ModelRouter } from '../router.js';
import type { Config } from '../config.js';

describe('ModelRouter', () => {
    const createConfig = (overrides: Partial<Config> = {}): Config => ({
        openai: { apiKey: 'test-openai-key' },
        anthropic: { apiKey: 'test-anthropic-key' },
        gemini: { apiKey: 'test-gemini-key' },
        deepseek: { apiKey: 'test-deepseek-key' },
        qwen: { apiKey: 'test-qwen-key' },
        glm: { apiKey: 'test-glm-key' },
        kimi: { apiKey: 'test-kimi-key' },
        ...overrides,
    });

    describe('getProvider', () => {
        it('should route gpt models to OpenAI', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('gpt-4');
            expect(provider.name).toBe('openai');
        });

        it('should route claude models to Anthropic', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('claude-3-opus');
            expect(provider.name).toBe('anthropic');
        });

        it('should route gemini models to Gemini', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('gemini-pro');
            expect(provider.name).toBe('gemini');
        });

        it('should route deepseek models to Deepseek', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('deepseek-chat');
            expect(provider.name).toBe('deepseek');
        });

        it('should route qwen models to Qwen', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('qwen-turbo');
            expect(provider.name).toBe('qwen');
        });

        it('should route glm models to GLM', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('glm-4');
            expect(provider.name).toBe('glm');
        });

        it('should route kimi models to Kimi', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('kimi-k2');
            expect(provider.name).toBe('kimi');
        });

        it('should route moonshot models to Kimi', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProvider('moonshot-v1-8k');
            expect(provider.name).toBe('kimi');
        });

        it('should throw for unknown model', () => {
            const router = new ModelRouter(createConfig());
            expect(() => router.getProvider('unknown-model')).toThrow('No provider found for model');
        });

        it('should throw if provider not configured', () => {
            const router = new ModelRouter({});
            expect(() => router.getProvider('gpt-4')).toThrow('No provider found for model');
        });
    });

    describe('getProviderByName', () => {
        it('should return provider by name', () => {
            const router = new ModelRouter(createConfig());
            const provider = router.getProviderByName('openai');
            expect(provider?.name).toBe('openai');
        });

        it('should return undefined for unconfigured provider', () => {
            const router = new ModelRouter({});
            expect(router.getProviderByName('openai')).toBeUndefined();
        });
    });

    describe('getAvailableProviders', () => {
        it('should return all configured providers', () => {
            const router = new ModelRouter(createConfig());
            const providers = router.getAvailableProviders();
            expect(providers).toContain('openai');
            expect(providers).toContain('anthropic');
            expect(providers).toContain('gemini');
        });

        it('should return empty array if no providers configured', () => {
            const router = new ModelRouter({});
            expect(router.getAvailableProviders()).toHaveLength(0);
        });
    });

    describe('hasProvider', () => {
        it('should return true for configured provider', () => {
            const router = new ModelRouter(createConfig());
            expect(router.hasProvider('openai')).toBe(true);
        });

        it('should return false for unconfigured provider', () => {
            const router = new ModelRouter({});
            expect(router.hasProvider('openai')).toBe(false);
        });
    });
});
