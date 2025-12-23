/**
 * Anthropic Provider - Claude models adapter with multimodal support
 * Converts OpenAI format to Anthropic format and vice versa
 */

import Anthropic from '@anthropic-ai/sdk';
import { BaseProvider } from './base.js';
import type {
    ChatCompletionRequest,
    ChatCompletionResponse,
    ChatCompletionChunk,
    ChatMessage,
    Model,
    ProviderConfig,
    ProviderName,
    MessageContent,
} from '../types/index.js';
import { getTextContent } from '../types/index.js';

// Define local types for Anthropic content blocks
type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

interface TextBlock {
    type: 'text';
    text: string;
}

interface ImageBlock {
    type: 'image';
    source: {
        type: 'base64';
        media_type: ImageMediaType;
        data: string;
    } | {
        type: 'url';
        url: string;
    };
}

type ContentBlock = TextBlock | ImageBlock;

export class AnthropicProvider extends BaseProvider {
    private client: Anthropic;

    constructor(config: ProviderConfig) {
        super(config);
        this.client = new Anthropic({
            apiKey: this.apiKey,
            baseURL: this.baseUrl,
            timeout: this.timeout,
            maxRetries: this.maxRetries,
        });
    }

    get name(): ProviderName {
        return 'anthropic';
    }

    get supportedModels(): string[] {
        return [
            // Claude 4.x 系列 (最新)
            'claude-sonnet-4-5',
            'claude-sonnet-4-5-20250514',
            'claude-opus-4',
            'claude-opus-4-20250514',
            // Claude 3.5 系列
            'claude-3-5-sonnet',
            'claude-3-5-sonnet-20241022',
            'claude-3-5-haiku',
            'claude-3-5-haiku-20241022',
            // Claude 3 系列
            'claude-3-opus',
            'claude-3-opus-20240229',
            'claude-3-sonnet',
            'claude-3-sonnet-20240229',
            'claude-3-haiku',
            'claude-3-haiku-20240307',
        ];
    }

    protected getDefaultBaseUrl(): string {
        return 'https://api.anthropic.com';
    }

    /**
     * Map short model names to full Anthropic model IDs
     */
    private mapModelName(model: string): string {
        const modelMap: Record<string, string> = {
            // Claude 4.x
            'claude-sonnet-4-5': 'claude-sonnet-4-5-20250514',
            'claude-opus-4': 'claude-opus-4-20250514',
            // Claude 3.5
            'claude-3-5-sonnet': 'claude-3-5-sonnet-20241022',
            'claude-3-5-haiku': 'claude-3-5-haiku-20241022',
            // Claude 3
            'claude-3-opus': 'claude-3-opus-20240229',
            'claude-3-sonnet': 'claude-3-sonnet-20240229',
            'claude-3-haiku': 'claude-3-haiku-20240307',
        };
        return modelMap[model] || model;
    }

    /**
     * Convert content to Anthropic format with multimodal support
     */
    private convertContentToAnthropic(content: MessageContent): string | ContentBlock[] {
        if (content === null) return '';
        if (typeof content === 'string') return content;

        const blocks: ContentBlock[] = [];

        for (const part of content) {
            switch (part.type) {
                case 'text':
                    blocks.push({ type: 'text', text: part.text });
                    break;
                case 'image':
                    blocks.push({
                        type: 'image',
                        source: {
                            type: 'base64',
                            media_type: part.media_type as ImageMediaType,
                            data: part.data,
                        },
                    });
                    break;
                case 'image_url':
                    if (part.image_url.url.startsWith('data:')) {
                        const match = part.image_url.url.match(/^data:([^;]+);base64,(.+)$/);
                        if (match) {
                            blocks.push({
                                type: 'image',
                                source: {
                                    type: 'base64',
                                    media_type: match[1] as ImageMediaType,
                                    data: match[2],
                                },
                            });
                        }
                    } else {
                        blocks.push({
                            type: 'image',
                            source: {
                                type: 'url',
                                url: part.image_url.url,
                            },
                        });
                    }
                    break;
                case 'file':
                case 'audio':
                    blocks.push({ type: 'text', text: `[${part.type} content]` });
                    break;
            }
        }

        return blocks.length === 1 && blocks[0].type === 'text'
            ? blocks[0].text
            : blocks;
    }

    /**
     * Extract system message and convert remaining messages to Anthropic format
     */
    private convertMessages(messages: ChatMessage[]): {
        system: string | undefined;
        messages: Anthropic.MessageParam[];
    } {
        let system: string | undefined;
        const anthropicMessages: Anthropic.MessageParam[] = [];

        for (const msg of messages) {
            if (msg.role === 'system') {
                system = getTextContent(msg.content);
            } else if (msg.role === 'user' || msg.role === 'assistant') {
                const content = this.convertContentToAnthropic(msg.content);
                anthropicMessages.push({
                    role: msg.role,
                    content: content as any, // Type assertion for SDK compatibility
                });
            }
        }

        return { system, messages: anthropicMessages };
    }

    private convertTools(tools?: any[]): Anthropic.Tool[] | undefined {
        if (!tools || tools.length === 0) return undefined;
        return tools.map((tool) => ({
            name: tool.function.name,
            description: tool.function.description,
            input_schema: tool.function.parameters || { type: 'object', properties: {} },
        }));
    }

    private convertToolChoice(toolChoice?: any): Anthropic.ToolChoice | undefined {
        if (!toolChoice) return undefined;
        if (toolChoice === 'auto') return { type: 'auto' };
        if (toolChoice === 'none') return undefined; // 'none' is default
        if (toolChoice === 'required') return { type: 'any' };
        if (typeof toolChoice === 'object' && toolChoice.function) {
            return { type: 'tool', name: toolChoice.function.name };
        }
        return undefined;
    }

    async chatCompletion(
        request: ChatCompletionRequest
    ): Promise<ChatCompletionResponse> {
        const { system, messages } = this.convertMessages(request.messages);

        const params: any = {
            model: this.mapModelName(request.model),
            max_tokens: request.max_tokens || 4096,
            system,
            messages,
            temperature: request.temperature,
            top_p: request.top_p,
            stop_sequences: request.stop
                ? Array.isArray(request.stop)
                    ? request.stop
                    : [request.stop]
                : undefined,
            tools: this.convertTools(request.tools),
            tool_choice: this.convertToolChoice(request.tool_choice),
        };

        if (request.thinking && request.thinking.type === 'enabled') {
            params.thinking = {
                type: 'enabled',
                budget_tokens: request.thinking.budget_tokens || 1024,
            };
            // when thinking is enabled, temperature must be 1.0 (or not set, defaulting to 1.0)
            // actually Anthropic requires temperature to NOT be set (or be 1) if thinking is enabled? 
            // Documentation says: "thinking... requires temperature to be set to 1.0 or omitted"
            // Let's ensure it's not incompatible.
            if (params.temperature !== 1 && params.temperature !== undefined) {
                delete params.temperature;
            }
        }

        const response = await this.client.messages.create(params);

        // Convert Anthropic response to OpenAI format
        let content = '';
        let reasoning_content = '';
        const toolCalls: any[] = [];

        for (const block of response.content) {
            if (block.type === 'text') {
                content += block.text;
            } else if (block.type === 'tool_use') {
                toolCalls.push({
                    id: block.id,
                    type: 'function',
                    function: {
                        name: block.name,
                        arguments: JSON.stringify(block.input),
                    },
                });
            } else if ((block as any).type === 'thinking') {
                reasoning_content += (block as any).thinking;
            } else if ((block as any).type === 'redacted_thinking') {
                // reasoning_content += '[Redacted Thinking]';
            }
        }

        return {
            id: response.id,
            object: 'chat.completion',
            created: this.getTimestamp(),
            model: request.model,
            choices: [
                {
                    index: 0,
                    message: {
                        role: 'assistant',
                        content: content || null,
                        tool_calls: toolCalls.length > 0 ? toolCalls : undefined,
                        reasoning_content: reasoning_content || undefined,
                    },
                    finish_reason: response.stop_reason === 'tool_use' ? 'tool_calls' : (response.stop_reason === 'end_turn' ? 'stop' : 'stop'),
                },
            ],
            usage: {
                prompt_tokens: response.usage.input_tokens,
                completion_tokens: response.usage.output_tokens,
                total_tokens: response.usage.input_tokens + response.usage.output_tokens,
            },
        };
    }

    async *chatCompletionStream(
        request: ChatCompletionRequest
    ): AsyncIterable<ChatCompletionChunk> {
        const { system, messages } = this.convertMessages(request.messages);
        const id = this.generateId();
        const created = this.getTimestamp();

        const params: any = {
            model: this.mapModelName(request.model),
            max_tokens: request.max_tokens || 4096,
            system,
            messages,
            temperature: request.temperature,
            top_p: request.top_p,
            tools: this.convertTools(request.tools),
            tool_choice: this.convertToolChoice(request.tool_choice),
        };

        if (request.thinking && request.thinking.type === 'enabled') {
            params.thinking = {
                type: 'enabled',
                budget_tokens: request.thinking.budget_tokens || 1024,
            };
            if (params.temperature !== 1 && params.temperature !== undefined) {
                delete params.temperature;
            }
        }

        const stream = await this.client.messages.stream(params);

        for await (const event of stream) {
            if (
                event.type === 'content_block_delta' &&
                event.delta.type === 'text_delta'
            ) {
                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                content: event.delta.text,
                            },
                            finish_reason: null,
                        },
                    ],
                };
            } else if (event.type === 'content_block_start' && (event.content_block as any).type === 'thinking') {
                // Thinking block started
                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                reasoning_content: (event.content_block as any).thinking,
                            },
                            finish_reason: null,
                        },
                    ],
                };
            } else if (event.type === 'content_block_delta' && (event.delta as any).type === 'thinking_delta') {
                // Thinking delta
                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                reasoning_content: (event.delta as any).thinking,
                            },
                            finish_reason: null,
                        },
                    ],
                };
            } else if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                tool_calls: [{
                                    index: 0,
                                    id: event.content_block.id,
                                    type: 'function',
                                    function: {
                                        name: event.content_block.name,
                                        arguments: '',
                                    }
                                }]
                            } as any,
                            finish_reason: null,
                        },
                    ],
                };
            } else if (event.type === 'content_block_delta' && event.delta.type === 'input_json_delta') {
                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                tool_calls: [{
                                    index: 0,
                                    function: {
                                        arguments: event.delta.partial_json,
                                    }
                                }]
                            } as any,
                            finish_reason: null,
                        },
                    ],
                };
            } else if (event.type === 'message_delta') {
                // Capture stop reason if needed, but usually we send it in the final chunk
                const finishReason = event.delta.stop_reason === 'tool_use' ? 'tool_calls' : (event.delta.stop_reason === 'end_turn' ? 'stop' : null);
                if (finishReason) {
                    yield {
                        id,
                        object: 'chat.completion.chunk',
                        created,
                        model: request.model,
                        choices: [
                            {
                                index: 0,
                                delta: {},
                                finish_reason: finishReason as any,
                            },
                        ],
                    };
                }
            } else if (event.type === 'message_stop') {
                // message_stop doesn't carry stop_reason in the event itself usually, 
                // it was in message_delta. 
                // We trust message_delta handled it or we send a default stop if we haven't sent one?
                // For safety we can ensure a stop is sent.
            }
        }
    }

    async listModels(): Promise<Model[]> {
        return this.supportedModels.map((id) => ({
            id,
            object: 'model' as const,
            created: this.getTimestamp(),
            owned_by: 'anthropic',
        }));
    }
}
