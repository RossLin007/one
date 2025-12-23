/**
 * Chat Completion Types - OpenAI Compatible with Multimodal Support
 */

import type { TokenUsage } from './common.js';

/**
 * Message role in a conversation
 */
export type MessageRole = 'system' | 'user' | 'assistant' | 'tool' | 'developer';

/**
 * Text content part
 */
export interface TextContentPart {
    type: 'text';
    text: string;
}

/**
 * Image URL content part
 */
export interface ImageUrlContentPart {
    type: 'image_url';
    image_url: {
        /** URL of the image (can be http(s) URL or data: URI) */
        url: string;
        /** Image detail level for vision models */
        detail?: 'auto' | 'low' | 'high';
    };
}

/**
 * Base64 encoded image content part
 */
export interface ImageContentPart {
    type: 'image';
    /** Base64 encoded image data */
    data: string;
    /** MIME type (e.g., 'image/png', 'image/jpeg') */
    media_type: string;
}

/**
 * File content part (for document processing)
 */
export interface FileContentPart {
    type: 'file';
    file: {
        /** File ID from uploaded file */
        file_id?: string;
        /** File URL */
        url?: string;
        /** Base64 encoded file data */
        data?: string;
        /** MIME type */
        media_type?: string;
        /** Original filename */
        filename?: string;
    };
}

/**
 * Audio content part
 */
export interface AudioContentPart {
    type: 'audio';
    audio: {
        /** Base64 encoded audio data */
        data: string;
        /** Audio format (e.g., 'wav', 'mp3') */
        format: string;
    };
}

/**
 * Union type for all content parts
 */
export type ContentPart =
    | TextContentPart
    | ImageUrlContentPart
    | ImageContentPart
    | FileContentPart
    | AudioContentPart;

/**
 * Message content - can be string or array of content parts
 */
export type MessageContent = string | ContentPart[] | null;

/**
 * Tool/Function call in assistant response
 */
export interface ToolCall {
    id: string;
    type: 'function';
    function: {
        name: string;
        arguments: string;
    };
}

/**
 * Tool/Function definition
 */
export interface Tool {
    type: 'function';
    function: {
        name: string;
        description?: string;
        parameters?: Record<string, unknown>;
    };
}

/**
 * Tool choice specification
 */
export interface ToolChoice {
    type: 'function';
    function: {
        name: string;
    };
}

/**
 * Chat message in a conversation (supports multimodal content)
 */
export interface ChatMessage {
    role: MessageRole;
    /** Content can be text string or array of content parts for multimodal */
    content: MessageContent;
    name?: string;
    tool_calls?: ToolCall[];
    tool_call_id?: string;
    /** Reasoning content for thinking models (e.g. DeepSeek R1) */
    reasoning_content?: string;
}

/**
 * Chat completion request (OpenAI compatible)
 */
export interface ChatCompletionRequest {
    model: string;
    messages: ChatMessage[];
    temperature?: number;
    top_p?: number;
    n?: number;
    stream?: boolean;
    stop?: string | string[];
    max_tokens?: number;
    presence_penalty?: number;
    frequency_penalty?: number;
    logit_bias?: Record<string, number>;
    user?: string;
    tools?: Tool[];
    tool_choice?: 'none' | 'auto' | 'required' | ToolChoice;
    response_format?: {
        type: 'text' | 'json_object';
    };
    /** Thinking mode configuration */
    thinking?: {
        type: 'enabled';
        budget_tokens?: number;
    };
}

/**
 * Choice in chat completion response
 */
export interface ChatChoice {
    index: number;
    message: ChatMessage;
    finish_reason: 'stop' | 'length' | 'tool_calls' | 'content_filter' | 'function_call' | null;
    logprobs?: unknown;
}

/**
 * Chat completion response (OpenAI compatible)
 */
export interface ChatCompletionResponse {
    id: string;
    object: 'chat.completion';
    created: number;
    model: string;
    choices: ChatChoice[];
    usage: TokenUsage;
    system_fingerprint?: string;
}

/**
 * Delta content in streaming response
 */
export interface ChatDelta {
    role?: MessageRole;
    content?: string | null;
    tool_calls?: Partial<ToolCall>[];
    reasoning_content?: string;
}

/**
 * Choice in streaming chunk
 */
export interface ChatChunkChoice {
    index: number;
    delta: ChatDelta;
    finish_reason: 'stop' | 'length' | 'tool_calls' | 'content_filter' | 'function_call' | null;
    logprobs?: unknown;
}

/**
 * Streaming chunk (OpenAI compatible)
 */
export interface ChatCompletionChunk {
    id: string;
    object: 'chat.completion.chunk';
    created: number;
    model: string;
    choices: ChatChunkChoice[];
    system_fingerprint?: string;
}

/**
 * Helper function to extract text from message content
 */
export function getTextContent(content: MessageContent): string {
    if (content === null) return '';
    if (typeof content === 'string') return content;

    return content
        .filter((part): part is TextContentPart => part.type === 'text')
        .map((part) => part.text)
        .join('');
}

/**
 * Helper function to check if content has images
 */
export function hasImages(content: MessageContent): boolean {
    if (content === null || typeof content === 'string') return false;
    return content.some((part) => part.type === 'image_url' || part.type === 'image');
}

/**
 * Helper function to extract images from content
 */
export function getImageParts(content: MessageContent): (ImageUrlContentPart | ImageContentPart)[] {
    if (content === null || typeof content === 'string') return [];
    return content.filter(
        (part): part is ImageUrlContentPart | ImageContentPart =>
            part.type === 'image_url' || part.type === 'image'
    );
}
