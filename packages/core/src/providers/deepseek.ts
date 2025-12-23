/**
 * Deepseek Provider - Deepseek models adapter
 * Deepseek API is OpenAI-compatible, so this uses the OpenAI SDK
 */

import OpenAI from 'openai';
import { BaseProvider } from './base.js';
import type {
    ChatCompletionRequest,
    ChatCompletionResponse,
    ChatCompletionChunk,
    Model,
    ProviderConfig,
    ProviderName,
    ChatChoice,
    ChatChunkChoice,
} from '../types/index.js';

export class DeepseekProvider extends BaseProvider {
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
        return 'deepseek';
    }

    get supportedModels(): string[] {
        return [
            'deepseek-chat',
            'deepseek-coder',
            'deepseek-reasoner',
        ];
    }

    protected getDefaultBaseUrl(): string {
        return 'https://api.deepseek.com';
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
                    reasoning_content: (choice.message as any).reasoning_content,
                },
                finish_reason: choice.finish_reason as ChatChoice['finish_reason'],
            })),
            usage: {
                prompt_tokens: response.usage?.prompt_tokens || 0,
                completion_tokens: response.usage?.completion_tokens || 0,
                total_tokens: response.usage?.total_tokens || 0,
                completion_tokens_details: response.usage?.completion_tokens_details ? {
                    reasoning_tokens: response.usage.completion_tokens_details.reasoning_tokens,
                } : undefined,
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
                        reasoning_content: (choice.delta as any).reasoning_content,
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
            owned_by: 'deepseek',
        }));
    }
}
