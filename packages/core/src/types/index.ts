/**
 * One Core - Unified Types
 * OpenAI-compatible type definitions with multimodal support
 */

export * from './chat.js';
export * from './model.js';
export * from './embedding.js';
export * from './common.js';

export interface ProviderConfig {
    apiKey: string;
    baseUrl?: string;
    timeout?: number;
    maxRetries?: number;
    /** List of supported model IDs for this provider instance */
    models?: string[];
    /** Custom provider name (for generic providers) */
    name?: string;
}

// Re-export helper functions
export {
    getTextContent,
    hasImages,
    getImageParts,
} from './chat.js';
