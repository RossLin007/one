/**
 * Base Provider - Abstract class for all AI providers
 */

import type {
    ChatCompletionRequest,
    ChatCompletionResponse,
    ChatCompletionChunk,
    Model,
    EmbeddingRequest,
    EmbeddingResponse,
    ProviderConfig,
    ProviderName,
} from '../types/index.js';

/**
 * Abstract base class for AI provider adapters
 * All providers must implement this interface
 */
export abstract class BaseProvider {
    protected apiKey: string;
    protected baseUrl: string;
    protected timeout: number;
    protected maxRetries: number;

    constructor(config: ProviderConfig) {
        this.apiKey = config.apiKey;
        this.baseUrl = config.baseUrl || this.getDefaultBaseUrl();
        this.timeout = config.timeout || 60000;
        this.maxRetries = config.maxRetries || 3;
    }

    /**
     * Provider name identifier
     */
    abstract get name(): ProviderName;

    /**
     * List of model IDs supported by this provider
     */
    abstract get supportedModels(): string[];

    /**
     * Default base URL for this provider
     */
    protected abstract getDefaultBaseUrl(): string;

    /**
     * Check if this provider supports a given model
     */
    supportsModel(model: string): boolean {
        return this.supportedModels.some((supported) => {
            if (supported.endsWith('*')) {
                const prefix = supported.slice(0, -1);
                return model.startsWith(prefix);
            }
            return model === supported;
        });
    }

    // TODO: Add tasks for dynamic model configuration
    // [ ] **Dynamic Model Configuration** <!-- id: 4 -->
    // - [ ] Create `GenericProvider` class <!-- id: 5 -->
    // - [ ] Define `ModelConfig` schema for `models.json` <!-- id: 6 -->
    // - [ ] Implement `ConfigLoader` to read `models.json` <!-- id: 7 -->
    // - [ ] Update `ModelRouter` to support dynamic providers <!-- id: 8 -->
    // - [ ] Add tests for dynamic configuration <!-- id: 9 -->
    // - [ ] **Core Refactoring** <!-- id: 10 -->
    // - [ ] Refactor `BaseProvider` to support dynamic model lists <!-- id: 11 -->

    /**
     * Create a chat completion (non-streaming)
     */
    abstract chatCompletion(
        request: ChatCompletionRequest
    ): Promise<ChatCompletionResponse>;

    /**
     * Create a chat completion (streaming)
     * Returns an async generator that yields chunks
     */
    abstract chatCompletionStream(
        request: ChatCompletionRequest
    ): AsyncIterable<ChatCompletionChunk>;

    /**
     * List available models from this provider
     */
    abstract listModels(): Promise<Model[]>;

    /**
     * Create embeddings (optional - not all providers support this)
     */
    async createEmbedding(_request: EmbeddingRequest): Promise<EmbeddingResponse> {
        throw new Error(`Embeddings not supported by ${this.name} provider`);
    }

    /**
     * Generate a unique completion ID
     */
    protected generateId(prefix: string = 'chatcmpl'): string {
        const random = Math.random().toString(36).substring(2, 15);
        return `${prefix}-${random}`;
    }

    /**
     * Get current Unix timestamp
     */
    protected getTimestamp(): number {
        return Math.floor(Date.now() / 1000);
    }
}
