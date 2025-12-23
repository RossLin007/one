/**
 * Qwen (通义千问) Provider - Alibaba Cloud Qwen models adapter
 * Uses OpenAI-compatible API via DashScope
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
} from '../types/index.js';

export class QwenProvider extends BaseProvider {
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
        return 'qwen';
    }

    get supportedModels(): string[] {
        return [
            'qwen-turbo',
            'qwen-plus',
            'qwen-max',
            'qwen-max-longcontext',
            'qwen-vl-plus',
            'qwen-vl-max',
            'qwen2.5-72b-instruct',
            'qwen2.5-32b-instruct',
            'qwen2.5-14b-instruct',
            'qwen2.5-7b-instruct',
        ];
    }

    protected getDefaultBaseUrl(): string {
        return 'https://dashscope.aliyuncs.com/compatible-mode/v1';
    }

    async chatCompletion(
        request: ChatCompletionRequest
    ): Promise<ChatCompletionResponse> {
        const response = await this.client.chat.completions.create({
            model: request.model,
            messages: request.messages as OpenAI.Chat.ChatCompletionMessageParam[],
            temperature: request.temperature,
            top_p: request.top_p,
            max_tokens: request.max_tokens,
            stop: request.stop,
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
        const stream = await this.client.chat.completions.create({
            model: request.model,
            messages: request.messages as OpenAI.Chat.ChatCompletionMessageParam[],
            temperature: request.temperature,
            top_p: request.top_p,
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
        return this.supportedModels.map((id) => ({
            id,
            object: 'model' as const,
            created: this.getTimestamp(),
            owned_by: 'alibaba',
        }));
    }

    async createEmbedding(request: EmbeddingRequest): Promise<EmbeddingResponse> {
        const model = request.model.startsWith('text-embedding')
            ? request.model
            : 'text-embedding-v2';

        const response = await this.client.embeddings.create({
            model,
            input: request.input,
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
