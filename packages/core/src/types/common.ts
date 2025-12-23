/**
 * Common types used across the One API
 */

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
 * API error response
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
 * Provider configuration
 */
export interface ProviderConfig {
    apiKey: string;
    baseUrl?: string;
    timeout?: number;
    maxRetries?: number;
}

/**
 * Supported AI providers
 */
export type ProviderName = 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'qwen' | 'glm' | 'kimi';
