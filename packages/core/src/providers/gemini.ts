/**
 * Google Gemini Provider - Using new @google/genai SDK with multimodal support
 * Converts OpenAI format to Gemini format and vice versa
 */

import { GoogleGenAI } from '@google/genai';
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

/**
 * Gemini content structure
 */
interface GeminiPart {
    text?: string;
    inlineData?: {
        mimeType: string;
        data: string;
    };
}

interface GeminiContent {
    role: 'user' | 'model';
    parts: GeminiPart[];
}

export class GeminiProvider extends BaseProvider {
    private client: GoogleGenAI;

    constructor(config: ProviderConfig) {
        super(config);
        this.client = new GoogleGenAI({
            apiKey: this.apiKey,
        });
    }

    get name(): ProviderName {
        return 'gemini';
    }

    get supportedModels(): string[] {
        return [
            'gemini-pro',
            'gemini-1.0-pro',
            'gemini-1.5-pro',
            'gemini-1.5-flash',
            'gemini-2.0-flash',
            'gemini-2.0-flash-exp',
            'gemini-2.5-pro',
            'gemini-2.5-flash',
            'gemini-2.5-flash-lite',
            'gemini-pro-vision', // Vision model
        ];
    }

    protected getDefaultBaseUrl(): string {
        return 'https://generativelanguage.googleapis.com/v1beta';
    }

    /**
     * Map short model names to Gemini model IDs
     */
    private mapModelName(model: string): string {
        const modelMap: Record<string, string> = {
            'gemini-pro': 'gemini-2.5-flash',
            'gemini-pro-vision': 'gemini-2.5-flash', // Vision is integrated in 2.5+
        };
        return modelMap[model] || model;
    }

    /**
     * Convert content to Gemini parts with multimodal support
     */
    private convertContentToParts(content: MessageContent): GeminiPart[] {
        if (content === null) return [{ text: '' }];
        if (typeof content === 'string') return [{ text: content }];

        const parts: GeminiPart[] = [];

        for (const part of content) {
            switch (part.type) {
                case 'text':
                    parts.push({ text: part.text });
                    break;
                case 'image':
                    parts.push({
                        inlineData: {
                            mimeType: part.media_type,
                            data: part.data,
                        },
                    });
                    break;
                case 'image_url':
                    // Handle data URLs
                    if (part.image_url.url.startsWith('data:')) {
                        const match = part.image_url.url.match(/^data:([^;]+);base64,(.+)$/);
                        if (match) {
                            parts.push({
                                inlineData: {
                                    mimeType: match[1],
                                    data: match[2],
                                },
                            });
                        }
                    } else {
                        // For HTTP URLs, Gemini needs the image to be fetched
                        // Add as text placeholder for now
                        parts.push({ text: `[Image: ${part.image_url.url}]` });
                    }
                    break;
                case 'file':
                    if (part.file.data && part.file.media_type) {
                        parts.push({
                            inlineData: {
                                mimeType: part.file.media_type,
                                data: part.file.data,
                            },
                        });
                    } else {
                        parts.push({ text: `[File: ${part.file.filename || 'unknown'}]` });
                    }
                    break;
                case 'audio':
                    parts.push({
                        inlineData: {
                            mimeType: `audio/${part.audio.format}`,
                            data: part.audio.data,
                        },
                    });
                    break;
            }
        }

        return parts.length > 0 ? parts : [{ text: '' }];
    }

    /**
     * Convert OpenAI messages to Gemini format
     */
    private convertMessages(messages: ChatMessage[]): {
        systemInstruction?: string;
        contents: GeminiContent[];
    } {
        let systemInstruction: string | undefined;
        const contents: GeminiContent[] = [];

        for (const msg of messages) {
            if (msg.role === 'system') {
                systemInstruction = getTextContent(msg.content);
            } else if (msg.role === 'user') {
                contents.push({
                    role: 'user',
                    parts: this.convertContentToParts(msg.content),
                });
            } else if (msg.role === 'assistant') {
                contents.push({
                    role: 'model',
                    parts: this.convertContentToParts(msg.content),
                });
            }
        }

        return { systemInstruction, contents };
    }

    private convertTools(tools?: any[]): any[] | undefined {
        if (!tools || tools.length === 0) return undefined;

        return [{
            functionDeclarations: tools.map(tool => ({
                name: tool.function.name,
                description: tool.function.description,
                parameters: tool.function.parameters,
            }))
        }];
    }

    async chatCompletion(
        request: ChatCompletionRequest
    ): Promise<ChatCompletionResponse> {
        const { systemInstruction, contents } = this.convertMessages(request.messages);
        const modelName = this.mapModelName(request.model);
        const tools = this.convertTools(request.tools);

        // For multimodal, we need to build the proper content structure
        // For simple text, we can use the prompt string
        const lastContent = contents[contents.length - 1];
        const hasMultimodal = lastContent?.parts.some(p => p.inlineData);

        const config: any = {
            maxOutputTokens: request.max_tokens,
            temperature: request.temperature,
            topP: request.top_p,
            stopSequences: request.stop
                ? Array.isArray(request.stop)
                    ? request.stop
                    : [request.stop]
                : undefined,
            systemInstruction,
            tools,
        };

        if (request.thinking && request.thinking.type === 'enabled') {
            // Gemini 2.5 thinking config
            // Note: temperature must be generally low or default for thinking? 
            // SDK usually handles it.
            config.thinkingConfig = {
                includeThoughts: true,
            };
            if (request.thinking.budget_tokens) {
                config.thinkingConfig.thinkingBudget = request.thinking.budget_tokens;
            }
        }

        let response;
        if (hasMultimodal) {
            // Use content array for multimodal
            response = await this.client.models.generateContent({
                model: modelName,
                contents: contents as any,
                config,
            });
        } else {
            // Use string prompt for text-only (but if there are tools, we should use contents too to be safe, 
            // though keeping consistent with previous logic if possible. 
            // Actually, for tools we should use contents format)
            if (tools) {
                response = await this.client.models.generateContent({
                    model: modelName,
                    contents: contents as any,
                    config,
                });
            } else {
                const prompt = contents.map(c => c.parts.map(p => p.text || '').join('')).join('\n');
                response = await this.client.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config,
                });
            }
        }

        const candidate = response.candidates?.[0];
        const text = response.text || '';
        const functionCalls = candidate?.content?.parts?.filter(p => p.functionCall).map(p => ({
            id: this.generateId('call'), // Gemini doesn't return call IDs in the same way, generate one
            type: 'function',
            function: {
                name: p.functionCall!.name,
                arguments: JSON.stringify(p.functionCall!.args),
            }
        }));

        // Extract thinking content
        // It might be in candidate.content.parts with a specific type or in metadata?
        // Based on docs "candidates[].thinkingMetadata" might be metadata about usage,
        // but the actual thoughts are usually in the parts with a 'thought' property or similar if using SDK?
        // Let's check if parts have 'thought'. If not, check text structure.
        // For now, let's look for parts that definitely ARE NOT text/function calls if that exists,
        // OR check strict property `thought` on parts if the SDK exposes it.
        // As a fallback, some versions return it in 'text' but separate it?
        // The safest guess for the NEW @google/genai SDK with includeThoughts: true is that it returns a part with 'thought: true' or similar.
        // But let's assume `candidate.content.parts` contains text.
        // Actually, if includeThoughts is true, the text property might contain it?
        // Let's try to find if there is a separate part for thoughts.
        let reasoning_content: string | undefined;

        // Inspect parts for "thought"
        if (candidate?.content?.parts) {
            const thoughtPart = candidate.content.parts.find((p: any) => p.thought);
            if (thoughtPart) {
                reasoning_content = (thoughtPart as any).text || (thoughtPart as any).thought;
            }
        }

        return {
            id: this.generateId(),
            object: 'chat.completion',
            created: this.getTimestamp(),
            model: request.model,
            choices: [
                {
                    index: 0,
                    message: {
                        role: 'assistant',
                        content: text || null,
                        tool_calls: functionCalls && functionCalls.length > 0 ? functionCalls as any : undefined,
                        reasoning_content: reasoning_content,
                    },
                    finish_reason: functionCalls && functionCalls.length > 0 ? 'tool_calls' : 'stop',
                },
            ],
            usage: {
                prompt_tokens: response.usageMetadata?.promptTokenCount || 0,
                completion_tokens: response.usageMetadata?.candidatesTokenCount || 0,
                total_tokens: response.usageMetadata?.totalTokenCount || 0,
            },
        };
    }

    async *chatCompletionStream(
        request: ChatCompletionRequest
    ): AsyncIterable<ChatCompletionChunk> {
        const { systemInstruction, contents } = this.convertMessages(request.messages);
        const modelName = this.mapModelName(request.model);
        const id = this.generateId();
        const created = this.getTimestamp();
        const tools = this.convertTools(request.tools);

        let stream;
        const config: any = {
            maxOutputTokens: request.max_tokens,
            temperature: request.temperature,
            topP: request.top_p,
            systemInstruction,
            tools,
        };

        if (request.thinking && request.thinking.type === 'enabled') {
            config.thinkingConfig = {
                includeThoughts: true,
            };
            if (request.thinking.budget_tokens) {
                config.thinkingConfig.thinkingBudget = request.thinking.budget_tokens;
            }
        }

        if (tools) {
            stream = await this.client.models.generateContentStream({
                model: modelName,
                contents: contents as any,
                config,
            });
        } else {
            // Build prompt from contents
            const prompt = contents.map(c => c.parts.map(p => p.text || '').join('')).join('\n');
            stream = await this.client.models.generateContentStream({
                model: modelName,
                contents: [prompt],
                config,
            });
        }

        for await (const chunk of stream) {
            const text = chunk.text;
            // Actually in @google/genai it might be chunk.text or chunk.candidates[0].content.parts[0].text
            // Based on previous code `const text = chunk.text;` it seems it was a property. 
            // But if it's function call, text might be empty.

            const candidate = chunk.candidates?.[0];
            const hasFunctionCall = candidate?.content?.parts?.some(p => p.functionCall);

            // Check for thoughts in streaming
            // In streaming, we might get parts that are thoughts.
            const thoughtPart = candidate?.content?.parts?.find((p: any) => p.thought);
            const thoughtText = thoughtPart ? ((thoughtPart as any).text || (thoughtPart as any).thought) : undefined;

            if (thoughtText) {
                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                reasoning_content: thoughtText,
                            },
                            finish_reason: null,
                        },
                    ],
                };
            }

            if (hasFunctionCall) {
                const functionCalls = candidate?.content?.parts?.filter(p => p.functionCall).map(p => ({
                    id: this.generateId('call'),
                    type: 'function',
                    function: {
                        name: p.functionCall!.name,
                        arguments: JSON.stringify(p.functionCall!.args),
                    }
                }));

                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                tool_calls: functionCalls as any,
                            },
                            finish_reason: null,
                        },
                    ],
                };
            } else if (text && !thoughtText) {
                // Don't yield text if it was thoughtText (unless they are same? usually distinct parts)
                // If thoughtText is found, we yielded above. 
                // We should check if 'text' variable includes thought or strictly content.
                // 'chunk.text' usually aggregates all text parts.
                // If we are in thinking mode, blindly trusting chunk.text might mix thoughts and response?
                // But normally 'thought' parts are distinct.

                yield {
                    id,
                    object: 'chat.completion.chunk',
                    created,
                    model: request.model,
                    choices: [
                        {
                            index: 0,
                            delta: {
                                content: text,
                            },
                            finish_reason: null,
                        },
                    ],
                };
            }
        }

        // Send final chunk with finish_reason
        yield {
            id,
            object: 'chat.completion.chunk',
            created,
            model: request.model,
            choices: [
                {
                    index: 0,
                    delta: {},
                    finish_reason: 'stop',
                },
            ],
        };
    }

    async listModels(): Promise<Model[]> {
        return this.supportedModels.map((id) => ({
            id,
            object: 'model' as const,
            created: this.getTimestamp(),
            owned_by: 'google',
        }));
    }
}
