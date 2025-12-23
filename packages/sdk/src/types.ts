/**
 * One SDK Types - OpenAI-compatible type definitions with multimodal support
 */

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
 * File content part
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
 * Tool choice specification
 */
export interface ToolChoice {
    type: 'function';
    function: {
        name: string;
    };
}

/**
 * Chat message (supports multimodal content)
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
 * Tool definition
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
 * Chat completion request options
 */
export interface ChatCompletionOptions {
    model: string;
    messages: ChatMessage[];
    temperature?: number;
    top_p?: number;
    max_tokens?: number;
    stream?: boolean;
    stop?: string | string[];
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
 * Token usage statistics
 */
export interface TokenUsage {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    completion_tokens_details?: {
        reasoning_tokens?: number;
        accepted_prediction_tokens?: number;
        rejected_prediction_tokens?: number;
    };
}

/**
 * Chat completion choice
 */
export interface ChatChoice {
    index: number;
    message: ChatMessage;
    finish_reason: 'stop' | 'length' | 'tool_calls' | 'content_filter' | 'function_call' | null;
}

/**
 * Chat completion response
 */
export interface ChatCompletionResponse {
    id: string;
    object: 'chat.completion';
    created: number;
    model: string;
    choices: ChatChoice[];
    usage: TokenUsage;
}

/**
 * Delta in streaming response
 */
export interface ChatDelta {
    role?: MessageRole;
    content?: string | null;
    tool_calls?: Partial<ToolCall>[];
    reasoning_content?: string;
}

/**
 * Streaming chunk choice
 */
export interface ChatChunkChoice {
    index: number;
    delta: ChatDelta;
    finish_reason: 'stop' | 'length' | 'tool_calls' | 'content_filter' | null;
}

/**
 * Streaming chunk
 */
export interface ChatCompletionChunk {
    id: string;
    object: 'chat.completion.chunk';
    created: number;
    model: string;
    choices: ChatChunkChoice[];
}

/**
 * Model object
 */
export interface Model {
    id: string;
    object: 'model';
    created: number;
    owned_by: string;
}

/**
 * Models list response
 */
export interface ModelsResponse {
    object: 'list';
    data: Model[];
}

/**
 * Embedding request options
 */
export interface EmbeddingOptions {
    model: string;
    input: string | string[];
    encoding_format?: 'float' | 'base64';
    dimensions?: number;
}

/**
 * Embedding object
 */
export interface Embedding {
    object: 'embedding';
    index: number;
    embedding: number[];
}

/**
 * Embedding response
 */
export interface EmbeddingResponse {
    object: 'list';
    data: Embedding[];
    model: string;
    usage: TokenUsage;
}

/**
 * API error
 */
export interface APIError {
    error: {
        message: string;
        type: string;
        code: string | null;
        param: string | null;
    };
}

/**
 * Helper function to create text content part
 */
export function text(content: string): TextContentPart {
    return { type: 'text', text: content };
}

/**
 * Helper function to create image URL content part
 */
export function imageUrl(url: string, detail?: 'auto' | 'low' | 'high'): ImageUrlContentPart {
    return { type: 'image_url', image_url: { url, detail } };
}

/**
 * Helper function to create base64 image content part
 */
export function imageBase64(data: string, mediaType: string): ImageContentPart {
    return { type: 'image', data, media_type: mediaType };
}

/**
 * Helper function to create file content part
 */
export function file(options: FileContentPart['file']): FileContentPart {
    return { type: 'file', file: options };
}

/**
 * Helper function to create audio content part
 */
export function audio(data: string, format: string): AudioContentPart {
    return { type: 'audio', audio: { data, format } };
}
