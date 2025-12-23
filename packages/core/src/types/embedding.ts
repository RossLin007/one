/**
 * Embedding Types - OpenAI Compatible
 */

import type { TokenUsage } from './common.js';

/**
 * Embedding request
 */
export interface EmbeddingRequest {
    model: string;
    input: string | string[];
    encoding_format?: 'float' | 'base64';
    dimensions?: number;
    user?: string;
}

/**
 * Single embedding object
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
