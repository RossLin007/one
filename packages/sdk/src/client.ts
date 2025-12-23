/**
 * One SDK Client - Main client for interacting with One API
 * Compatible with OpenAI SDK interface
 */

import { StreamingChat, StreamingChatOptions } from './streaming.js';
import type {
    ChatCompletionOptions,
    ChatCompletionResponse,
    ChatCompletionChunk,
    ModelsResponse,
    Model,
    EmbeddingOptions,
    EmbeddingResponse,
    APIError,
} from './types.js';

/**
 * Client configuration options
 */
export interface OneClientOptions {
    /** API key for authentication */
    apiKey: string;
    /** Base URL for the API (default: http://localhost:3000) */
    baseUrl?: string;
    /** Request timeout in milliseconds (default: 60000) */
    timeout?: number;
    /** Default headers to include in all requests */
    defaultHeaders?: Record<string, string>;
}

/**
 * Chat completions interface with overloaded create method
 */
interface ChatCompletions {
    /**
     * Create a streaming chat completion
     */
    create(options: ChatCompletionOptions & { stream: true }): Promise<AsyncIterable<ChatCompletionChunk>>;

    /**
     * Create a non-streaming chat completion
     */
    create(options: ChatCompletionOptions & { stream?: false }): Promise<ChatCompletionResponse>;
}

/**
 * Chat interface
 */
interface Chat {
    completions: ChatCompletions;
}

/**
 * Models interface
 */
interface Models {
    list(): Promise<ModelsResponse>;
    retrieve(model: string): Promise<Model>;
}

/**
 * Embeddings interface
 */
interface Embeddings {
    create(options: EmbeddingOptions): Promise<EmbeddingResponse>;
}

/**
 * One API Client
 * Provides OpenAI-compatible interface for One API
 */
export class OneClient {
    private apiKey: string;
    private baseUrl: string;
    private timeout: number;
    private defaultHeaders: Record<string, string>;

    /** Chat completions API */
    public readonly chat: Chat;

    /** Models API */
    public readonly models: Models;

    /** Embeddings API */
    public readonly embeddings: Embeddings;

    constructor(options: OneClientOptions) {
        this.apiKey = options.apiKey;
        this.baseUrl = (options.baseUrl || 'http://localhost:3000').replace(/\/$/, '');
        this.timeout = options.timeout || 60000;
        this.defaultHeaders = options.defaultHeaders || {};

        // Initialize API interfaces with bound methods
        const self = this;

        this.chat = {
            completions: {
                create: ((options: ChatCompletionOptions) => {
                    if (options.stream) {
                        return self.createStreamingChatCompletion(options);
                    }
                    return self.createChatCompletion(options);
                }) as ChatCompletions['create'],
            },
        };

        this.models = {
            list: this.listModels.bind(this),
            retrieve: this.retrieveModel.bind(this),
        };

        this.embeddings = {
            create: this.createEmbedding.bind(this),
        };
    }

    /**
     * Make an HTTP request to the API
     */
    private async request<T>(
        method: string,
        path: string,
        body?: unknown
    ): Promise<T> {
        const url = `${this.baseUrl}${path}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.apiKey}`,
                    ...this.defaultHeaders,
                },
                body: body ? JSON.stringify(body) : undefined,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const error = (await response.json()) as APIError;
                throw new Error(error.error?.message || `HTTP ${response.status}`);
            }

            return (await response.json()) as T;
        } catch (error) {
            clearTimeout(timeoutId);
            throw error;
        }
    }

    /**
     * Make a streaming request to the API
     */
    private async *requestStream(
        path: string,
        body: unknown
    ): AsyncIterable<ChatCompletionChunk> {
        const url = `${this.baseUrl}${path}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.apiKey}`,
                ...this.defaultHeaders,
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const error = (await response.json()) as APIError;
            throw new Error(error.error?.message || `HTTP ${response.status}`);
        }

        if (!response.body) {
            throw new Error('Response body is null');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed || !trimmed.startsWith('data:')) continue;

                    const data = trimmed.slice(5).trim();
                    if (data === '[DONE]') return;

                    try {
                        const chunk = JSON.parse(data) as ChatCompletionChunk;
                        yield chunk;
                    } catch {
                        // Skip malformed JSON
                    }
                }
            }
        } finally {
            reader.releaseLock();
        }
    }

    /**
     * Create a non-streaming chat completion
     */
    private async createChatCompletion(
        options: ChatCompletionOptions
    ): Promise<ChatCompletionResponse> {
        return this.request<ChatCompletionResponse>('POST', '/v1/chat/completions', {
            ...options,
            stream: false,
        });
    }

    /**
     * Create a streaming chat completion
     */
    private async createStreamingChatCompletion(
        options: ChatCompletionOptions
    ): Promise<AsyncIterable<ChatCompletionChunk>> {
        return this.requestStream('/v1/chat/completions', {
            ...options,
            stream: true,
        });
    }

    /**
     * List all available models
     */
    private async listModels(): Promise<ModelsResponse> {
        return this.request<ModelsResponse>('GET', '/v1/models');
    }

    /**
     * Retrieve a specific model
     */
    private async retrieveModel(model: string): Promise<Model> {
        return this.request<Model>('GET', `/v1/models/${encodeURIComponent(model)}`);
    }

    /**
     * Create embeddings
     */
    private async createEmbedding(options: EmbeddingOptions): Promise<EmbeddingResponse> {
        return this.request<EmbeddingResponse>('POST', '/v1/embeddings', options);
    }

    /**
     * Create a streaming chat helper for easier streaming consumption
     */
    createStreamingChat(options: StreamingChatOptions): StreamingChat {
        return new StreamingChat({
            ...options,
            client: this,
        });
    }
}
