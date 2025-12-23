/**
 * Tests for BaseProvider abstract class
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { BaseProvider } from '../../providers/base.js';
import type {
    ChatCompletionRequest,
    ChatCompletionResponse,
    ChatCompletionChunk,
    Model,
    ProviderConfig,
    ProviderName,
} from '../../types/index.js';

// Concrete implementation for testing
class TestProvider extends BaseProvider {
    name: ProviderName = 'openai';
    supportedModels = ['test-model-1', 'test-model-2'];

    getDefaultBaseUrl(): string {
        return 'https://test.api.com/v1';
    }

    // Expose protected methods for testing
    public testGenerateId(prefix: string): string {
        return this.generateId(prefix);
    }

    public testGetTimestamp(): number {
        return this.getTimestamp();
    }

    async chatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
        return {
            id: this.generateId('test'),
            object: 'chat.completion',
            created: this.getTimestamp(),
            model: request.model,
            choices: [{
                index: 0,
                message: { role: 'assistant', content: 'Test response' },
                finish_reason: 'stop',
            }],
            usage: {
                prompt_tokens: 10,
                completion_tokens: 5,
                total_tokens: 15,
            },
        };
    }

    async *chatCompletionStream(request: ChatCompletionRequest): AsyncIterable<ChatCompletionChunk> {
        yield {
            id: this.generateId('test'),
            object: 'chat.completion.chunk',
            created: this.getTimestamp(),
            model: request.model,
            choices: [{
                index: 0,
                delta: { content: 'Test' },
                finish_reason: null,
            }],
        };
        yield {
            id: this.generateId('test'),
            object: 'chat.completion.chunk',
            created: this.getTimestamp(),
            model: request.model,
            choices: [{
                index: 0,
                delta: { content: ' response' },
                finish_reason: 'stop',
            }],
        };
    }

    async listModels(): Promise<Model[]> {
        return this.supportedModels.map(id => ({
            id,
            object: 'model' as const,
            created: this.getTimestamp(),
            owned_by: this.name,
        }));
    }
}

describe('BaseProvider', () => {
    const config: ProviderConfig = { apiKey: 'test-key' };
    let provider: TestProvider;

    beforeEach(() => {
        provider = new TestProvider(config);
    });

    describe('constructor', () => {
        it('should store config', () => {
            expect(provider).toBeDefined();
        });
    });

    describe('supportsModel', () => {
        it('should return true for supported models', () => {
            expect(provider.supportsModel('test-model-1')).toBe(true);
            expect(provider.supportsModel('test-model-2')).toBe(true);
        });

        it('should return false for unsupported models', () => {
            expect(provider.supportsModel('unknown-model')).toBe(false);
        });
    });

    describe('getDefaultBaseUrl', () => {
        it('should return the default base URL', () => {
            expect(provider.getDefaultBaseUrl()).toBe('https://test.api.com/v1');
        });
    });

    describe('generateId (via testGenerateId)', () => {
        it('should generate unique IDs with prefix', () => {
            const id1 = provider.testGenerateId('test');
            const id2 = provider.testGenerateId('test');

            expect(id1).toMatch(/^test-/);
            expect(id2).toMatch(/^test-/);
            expect(id1).not.toBe(id2);
        });

        it('should use different prefixes', () => {
            const chatId = provider.testGenerateId('chatcmpl');
            const embId = provider.testGenerateId('emb');

            expect(chatId).toMatch(/^chatcmpl-/);
            expect(embId).toMatch(/^emb-/);
        });
    });

    describe('getTimestamp (via testGetTimestamp)', () => {
        it('should return a Unix timestamp', () => {
            const before = Math.floor(Date.now() / 1000);
            const timestamp = provider.testGetTimestamp();
            const after = Math.floor(Date.now() / 1000);

            expect(timestamp).toBeGreaterThanOrEqual(before);
            expect(timestamp).toBeLessThanOrEqual(after);
        });
    });

    describe('chatCompletion', () => {
        it('should return a chat completion response', async () => {
            const request: ChatCompletionRequest = {
                model: 'test-model-1',
                messages: [{ role: 'user', content: 'Hello' }],
            };

            const response = await provider.chatCompletion(request);

            expect(response.object).toBe('chat.completion');
            expect(response.model).toBe('test-model-1');
            expect(response.choices).toHaveLength(1);
            expect(response.choices[0].message.content).toBe('Test response');
        });
    });

    describe('chatCompletionStream', () => {
        it('should yield chat completion chunks', async () => {
            const request: ChatCompletionRequest = {
                model: 'test-model-1',
                messages: [{ role: 'user', content: 'Hello' }],
            };

            const chunks: ChatCompletionChunk[] = [];
            for await (const chunk of provider.chatCompletionStream(request)) {
                chunks.push(chunk);
            }

            expect(chunks).toHaveLength(2);
            expect(chunks[0].choices[0].delta.content).toBe('Test');
            expect(chunks[1].choices[0].delta.content).toBe(' response');
            expect(chunks[1].choices[0].finish_reason).toBe('stop');
        });
    });

    describe('listModels', () => {
        it('should return list of models', async () => {
            const models = await provider.listModels();

            expect(models).toHaveLength(2);
            expect(models[0].id).toBe('test-model-1');
            expect(models[1].id).toBe('test-model-2');
            expect(models[0].owned_by).toBe('openai');
        });
    });

    describe('createEmbedding', () => {
        it('should throw not supported error by default', async () => {
            await expect(
                provider.createEmbedding({
                    model: 'text-embedding-ada-002',
                    input: 'test',
                })
            ).rejects.toThrow('Embeddings not supported');
        });
    });
});
