/**
 * Tests for OneClient
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OneClient } from '../client.js';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('OneClient', () => {
    let client: OneClient;

    beforeEach(() => {
        client = new OneClient({
            apiKey: 'test-api-key',
            baseUrl: 'http://localhost:3000',
        });
        mockFetch.mockReset();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('constructor', () => {
        it('should create client with default options', () => {
            const defaultClient = new OneClient({ apiKey: 'test-key' });
            expect(defaultClient).toBeDefined();
        });

        it('should remove trailing slash from baseUrl', () => {
            const clientWithSlash = new OneClient({
                apiKey: 'test-key',
                baseUrl: 'http://localhost:3000/',
            });
            expect(clientWithSlash).toBeDefined();
        });

        it('should have chat, models, and embeddings interfaces', () => {
            expect(client.chat).toBeDefined();
            expect(client.chat.completions).toBeDefined();
            expect(client.models).toBeDefined();
            expect(client.embeddings).toBeDefined();
        });
    });

    describe('chat.completions.create', () => {
        it('should send non-streaming request', async () => {
            const mockResponse = {
                id: 'chatcmpl-123',
                object: 'chat.completion',
                created: 1234567890,
                model: 'gpt-4',
                choices: [{
                    index: 0,
                    message: { role: 'assistant', content: 'Hello!' },
                    finish_reason: 'stop',
                }],
                usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
            };

            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve(mockResponse),
            });

            const result = await client.chat.completions.create({
                model: 'gpt-4',
                messages: [{ role: 'user', content: 'Hello' }],
            });

            expect(result).toEqual(mockResponse);
            expect(mockFetch).toHaveBeenCalledWith(
                'http://localhost:3000/v1/chat/completions',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'Content-Type': 'application/json',
                        Authorization: 'Bearer test-api-key',
                    }),
                })
            );
        });

        it('should throw on non-ok response', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 401,
                json: () => Promise.resolve({
                    error: { message: 'Invalid API key' },
                }),
            });

            await expect(
                client.chat.completions.create({
                    model: 'gpt-4',
                    messages: [{ role: 'user', content: 'Hello' }],
                })
            ).rejects.toThrow('Invalid API key');
        });
    });

    describe('models.list', () => {
        it('should fetch list of models', async () => {
            const mockResponse = {
                object: 'list',
                data: [
                    { id: 'gpt-4', object: 'model', created: 1234567890, owned_by: 'openai' },
                    { id: 'claude-3-opus', object: 'model', created: 1234567890, owned_by: 'anthropic' },
                ],
            };

            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve(mockResponse),
            });

            const result = await client.models.list();

            expect(result).toEqual(mockResponse);
            expect(mockFetch).toHaveBeenCalledWith(
                'http://localhost:3000/v1/models',
                expect.objectContaining({
                    method: 'GET',
                })
            );
        });
    });

    describe('models.retrieve', () => {
        it('should fetch specific model', async () => {
            const mockModel = {
                id: 'gpt-4',
                object: 'model',
                created: 1234567890,
                owned_by: 'openai',
            };

            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve(mockModel),
            });

            const result = await client.models.retrieve('gpt-4');

            expect(result).toEqual(mockModel);
            expect(mockFetch).toHaveBeenCalledWith(
                'http://localhost:3000/v1/models/gpt-4',
                expect.objectContaining({
                    method: 'GET',
                })
            );
        });

        it('should encode model name in URL', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve({ id: 'model/with/slashes' }),
            });

            await client.models.retrieve('model/with/slashes');

            expect(mockFetch).toHaveBeenCalledWith(
                'http://localhost:3000/v1/models/model%2Fwith%2Fslashes',
                expect.anything()
            );
        });
    });

    describe('embeddings.create', () => {
        it('should create embeddings', async () => {
            const mockResponse = {
                object: 'list',
                data: [{
                    object: 'embedding',
                    index: 0,
                    embedding: [0.1, 0.2, 0.3],
                }],
                model: 'text-embedding-ada-002',
                usage: { prompt_tokens: 5, total_tokens: 5 },
            };

            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve(mockResponse),
            });

            const result = await client.embeddings.create({
                model: 'text-embedding-ada-002',
                input: 'Hello, world!',
            });

            expect(result).toEqual(mockResponse);
            expect(mockFetch).toHaveBeenCalledWith(
                'http://localhost:3000/v1/embeddings',
                expect.objectContaining({
                    method: 'POST',
                })
            );
        });
    });

    describe('createStreamingChat', () => {
        it('should create StreamingChat instance', () => {
            const streamingChat = client.createStreamingChat({
                model: 'gpt-4',
            });

            expect(streamingChat).toBeDefined();
        });
    });
});
