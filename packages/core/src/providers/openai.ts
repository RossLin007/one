/**
 * OpenAI Provider - Direct passthrough adapter with multimodal support
 */

import OpenAI from 'openai';
import { BaseProvider } from './base.js';
import type {
    ChatCompletionRequest,
    ChatCompletionResponse,
    ChatCompletionChunk,
    Model,
    EmbeddingRequest,
    EmbeddingResponse,
    ProviderConfig,
    ProviderName,
    ChatChoice,
    ChatChunkChoice,
    ChatMessage,
    MessageContent,
} from '../types/index.js';

export class OpenAIProvider extends BaseProvider {
    private client: OpenAI;

    constructor(config: ProviderConfig) {
        super(config);
        this.client = new OpenAI({
            apiKey: this.apiKey,
            baseURL: this.baseUrl,
            timeout: this.timeout,
            maxRetries: this.maxRetries,
        });
    }

    get name(): ProviderName {
        return 'openai';
    }

    get supportedModels(): string[] {
        return [
            'gpt-4',
            'gpt-4-turbo',
            'gpt-4-turbo-preview',
            'gpt-4o',
            'gpt-4o-mini',
            'gpt-3.5-turbo',
            'gpt-3.5-turbo-16k',
            'o1',
            'o1-mini',
            'o1-preview',
        ];
    }

    protected getDefaultBaseUrl(): string {
        return 'https://api.openai.com/v1';
    }

    /**
     * Convert our multimodal content to OpenAI format
     */
    private convertContent(content: MessageContent): string | OpenAI.Chat.ChatCompletionContentPart[] {
        if (content === null) return '';
        if (typeof content === 'string') return content;

        return content.map((part): OpenAI.Chat.ChatCompletionContentPart => {
            switch (part.type) {
                case 'text':
                    return { type: 'text', text: part.text };
                case 'image_url':
                    return {
                        type: 'image_url',
                        image_url: {
                            url: part.image_url.url,
                            detail: part.image_url.detail,
                        },
                    };
                case 'image':
                    // Convert base64 to data URL
                    return {
                        type: 'image_url',
                        image_url: {
                            url: `data:${part.media_type};base64,${part.data}`,
                        },
                    };
                case 'file':
                case 'audio':
                    // OpenAI doesn't support these directly, convert to text placeholder
                    return { type: 'text', text: `[${part.type} content]` };
                default:
                    return { type: 'text', text: '' };
            }
        });
    }

    /**
     * Convert messages to OpenAI format
     */
    private convertMessages(messages: ChatMessage[]): OpenAI.Chat.ChatCompletionMessageParam[] {
        return messages.map((msg) => {
            const content = this.convertContent(msg.content);
            return {
                role: msg.role as 'system' | 'user' | 'assistant' | 'tool',
                content,
                name: msg.name,
                tool_call_id: msg.tool_call_id,
            } as OpenAI.Chat.ChatCompletionMessageParam;
        });
    }

    async chatCompletion(
        request: ChatCompletionRequest
    ): Promise<ChatCompletionResponse> {
        const messages = this.convertMessages(request.messages);

        const response = await this.client.chat.completions.create({
            model: request.model,
            messages,
            temperature: request.temperature,
            top_p: request.top_p,
            n: request.n,
            stop: request.stop,
            max_tokens: request.max_tokens,
            presence_penalty: request.presence_penalty,
            frequency_penalty: request.frequency_penalty,
            logit_bias: request.logit_bias,
            user: request.user,
            tools: request.tools as OpenAI.Chat.ChatCompletionTool[] | undefined,
            tool_choice: request.tool_choice as OpenAI.Chat.ChatCompletionToolChoiceOption | undefined,
            stream: false as const,
        });

        return {
            id: response.id,
            object: 'chat.completion',
            created: response.created,
            model: response.model,
            choices: response.choices.map((choice): ChatChoice => ({
                index: choice.index,
                message: {
                    role: choice.message.role,
                    content: choice.message.content,
                    tool_calls: choice.message.tool_calls?.map((tc) => ({
                        id: tc.id,
                        type: tc.type,
                        function: tc.function,
                    })),
                },
                finish_reason: choice.finish_reason as ChatChoice['finish_reason'],
            })),
            usage: {
                prompt_tokens: response.usage?.prompt_tokens || 0,
                completion_tokens: response.usage?.completion_tokens || 0,
                total_tokens: response.usage?.total_tokens || 0,
            },
        };
    }

    async *chatCompletionStream(
        request: ChatCompletionRequest
    ): AsyncIterable<ChatCompletionChunk> {
        const messages = this.convertMessages(request.messages);

        const stream = await this.client.chat.completions.create({
            model: request.model,
            messages,
            temperature: request.temperature,
            top_p: request.top_p,
            stop: request.stop,
            max_tokens: request.max_tokens,
            tools: request.tools as OpenAI.Chat.ChatCompletionTool[] | undefined,
            tool_choice: request.tool_choice as OpenAI.Chat.ChatCompletionToolChoiceOption | undefined,
            stream: true as const,
        });

        for await (const chunk of stream) {
            yield {
                id: chunk.id,
                object: 'chat.completion.chunk',
                created: chunk.created,
                model: chunk.model,
                choices: chunk.choices.map((choice): ChatChunkChoice => ({
                    index: choice.index,
                    delta: {
                        role: choice.delta.role,
                        content: choice.delta.content,
                        tool_calls: choice.delta.tool_calls?.map((tc) => ({
                            id: tc.id,
                            type: tc.type,
                            function: tc.function ? {
                                name: tc.function.name || '',
                                arguments: tc.function.arguments || '',
                            } : undefined,
                        })),
                    },
                    finish_reason: choice.finish_reason as ChatChunkChoice['finish_reason'],
                })),
            };
        }
    }

    async listModels(): Promise<Model[]> {
        const response = await this.client.models.list();
        return response.data.map((model) => ({
            id: model.id,
            object: 'model' as const,
            created: model.created,
            owned_by: model.owned_by,
        }));
    }

    async createEmbedding(request: EmbeddingRequest): Promise<EmbeddingResponse> {
        const response = await this.client.embeddings.create({
            model: request.model,
            input: request.input,
            encoding_format: request.encoding_format,
            dimensions: request.dimensions,
            user: request.user,
        });

        return {
            object: 'list',
            data: response.data.map((item) => ({
                object: 'embedding' as const,
                index: item.index,
                embedding: item.embedding,
            })),
            model: response.model,
            usage: {
                prompt_tokens: response.usage.prompt_tokens,
                completion_tokens: 0,
                total_tokens: response.usage.total_tokens,
            },
        };
    }
}
