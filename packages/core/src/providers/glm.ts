/**
 * Zhipu GLM Provider - OpenAI compatible adapter
 * Uses OpenAI SDK with Zhipu's API endpoint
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
    ChatMessage,
    MessageContent,
} from '../types/index.js';
import { getTextContent } from '../types/index.js';

export class GLMProvider extends BaseProvider {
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
        return 'glm';
    }

    get supportedModels(): string[] {
        return [
            // GLM-4 系列
            'glm-4',
            'glm-4-plus',
            'glm-4-air',
            'glm-4-airx',
            'glm-4-long',
            'glm-4-flash',
            'glm-4-flashx',
            // GLM-Z1 推理系列
            'glm-z1-air',
            'glm-z1-airx',
            'glm-z1-flash',
            // 多模态
            'glm-4v',
            'glm-4v-plus',
            // 其他
            'codegeex-4',
            'charglm-4',
        ];
    }

    protected getDefaultBaseUrl(): string {
        return 'https://open.bigmodel.cn/api/paas/v4';
    }

    /**
     * Convert multimodal content to OpenAI format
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
                    return {
                        type: 'image_url',
                        image_url: {
                            url: `data:${part.media_type};base64,${part.data}`,
                        },
                    };
                default:
                    return { type: 'text', text: getTextContent([part]) };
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
            stop: request.stop,
            max_tokens: request.max_tokens,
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
        // GLM doesn't have a list models endpoint, return static list
        return this.supportedModels.map((id) => ({
            id,
            object: 'model' as const,
            created: this.getTimestamp(),
            owned_by: 'zhipu',
        }));
    }
}
