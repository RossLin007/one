/**
 * Streaming Chat Helper - Makes working with streaming responses easier
 */

import type { OneClient } from './client.js';
import type {
    ChatMessage,
    ChatCompletionChunk,
    ChatCompletionOptions,
} from './types.js';

/**
 * Streaming chat configuration
 */
export interface StreamingChatOptions {
    /** Model to use */
    model: string;
    /** System prompt */
    systemPrompt?: string;
    /** Temperature (0-2) */
    temperature?: number;
    /** Max tokens to generate */
    maxTokens?: number;
    /** One client instance (internal) */
    client?: OneClient;
}

/**
 * Callback for streaming events
 */
export interface StreamingCallbacks {
    /** Called when a new content chunk arrives */
    onContent?: (content: string) => void;
    /** Called when the stream is complete */
    onComplete?: (fullContent: string) => void;
    /** Called on error */
    onError?: (error: Error) => void;
}

/**
 * Streaming Chat Helper
 * Provides a simpler interface for streaming chat completions
 */
export class StreamingChat {
    private client: OneClient;
    private model: string;
    private systemPrompt?: string;
    private temperature?: number;
    private maxTokens?: number;
    private messages: ChatMessage[] = [];

    constructor(options: StreamingChatOptions & { client: OneClient }) {
        this.client = options.client;
        this.model = options.model;
        this.systemPrompt = options.systemPrompt;
        this.temperature = options.temperature;
        this.maxTokens = options.maxTokens;

        // Add system message if provided
        if (this.systemPrompt) {
            this.messages.push({
                role: 'system',
                content: this.systemPrompt,
            });
        }
    }

    /**
     * Send a message and stream the response
     */
    async send(
        content: string,
        callbacks?: StreamingCallbacks
    ): Promise<string> {
        // Add user message
        this.messages.push({
            role: 'user',
            content,
        });

        const options: ChatCompletionOptions = {
            model: this.model,
            messages: [...this.messages],
            stream: true,
            temperature: this.temperature,
            max_tokens: this.maxTokens,
        };

        let fullContent = '';

        try {
            const stream = await this.client.chat.completions.create({
                ...options,
                stream: true,
            });

            for await (const chunk of stream as AsyncIterable<ChatCompletionChunk>) {
                const delta = chunk.choices[0]?.delta?.content;
                if (delta) {
                    fullContent += delta;
                    callbacks?.onContent?.(delta);
                }
            }

            // Add assistant message to history
            this.messages.push({
                role: 'assistant',
                content: fullContent,
            });

            callbacks?.onComplete?.(fullContent);
            return fullContent;
        } catch (error) {
            const err = error instanceof Error ? error : new Error(String(error));
            callbacks?.onError?.(err);
            throw err;
        }
    }

    /**
     * Send a message without streaming
     */
    async sendNonStreaming(content: string): Promise<string> {
        // Add user message
        this.messages.push({
            role: 'user',
            content,
        });

        const response = await this.client.chat.completions.create({
            model: this.model,
            messages: [...this.messages],
            stream: false,
            temperature: this.temperature,
            max_tokens: this.maxTokens,
        });

        const msgContent = response.choices[0]?.message?.content;
        const assistantContent = typeof msgContent === 'string' ? msgContent : '';

        // Add assistant message to history
        this.messages.push({
            role: 'assistant',
            content: assistantContent,
        });

        return assistantContent;
    }

    /**
     * Get conversation history
     */
    getHistory(): ChatMessage[] {
        return [...this.messages];
    }

    /**
     * Clear conversation history
     */
    clearHistory(): void {
        this.messages = [];
        if (this.systemPrompt) {
            this.messages.push({
                role: 'system',
                content: this.systemPrompt,
            });
        }
    }

    /**
     * Add a message to the history
     */
    addMessage(message: ChatMessage): void {
        this.messages.push(message);
    }
}
