/**
 * Tests for custom error types
 */

import { describe, it, expect } from 'vitest';
import {
    OneAPIError,
    AuthenticationError,
    RateLimitError,
    InvalidRequestError,
    ProviderNotFoundError,
    ProviderError,
    TimeoutError,
    NotSupportedError,
    ContentFilterError,
    isOneAPIError,
    isRetryableError,
} from '../errors.js';

describe('OneAPIError', () => {
    it('should create error with all properties', () => {
        const error = new OneAPIError('Test error', {
            code: 'test_error',
            statusCode: 500,
            provider: 'openai',
            meta: { foo: 'bar' },
        });

        expect(error.message).toBe('Test error');
        expect(error.code).toBe('test_error');
        expect(error.statusCode).toBe(500);
        expect(error.provider).toBe('openai');
        expect(error.meta).toEqual({ foo: 'bar' });
        expect(error.name).toBe('OneAPIError');
    });

    it('should be an instance of Error', () => {
        const error = new OneAPIError('Test', { code: 'test' });
        expect(error).toBeInstanceOf(Error);
        expect(error).toBeInstanceOf(OneAPIError);
    });

    it('should serialize to JSON correctly', () => {
        const error = new OneAPIError('Test error', {
            code: 'test_error',
            statusCode: 400,
            provider: 'anthropic',
        });

        const json = error.toJSON();
        expect(json).toEqual({
            name: 'OneAPIError',
            message: 'Test error',
            code: 'test_error',
            statusCode: 400,
            provider: 'anthropic',
            meta: undefined,
        });
    });
});

describe('AuthenticationError', () => {
    it('should have correct defaults', () => {
        const error = new AuthenticationError();
        expect(error.message).toBe('Authentication failed');
        expect(error.code).toBe('authentication_error');
        expect(error.statusCode).toBe(401);
        expect(error.name).toBe('AuthenticationError');
    });

    it('should allow custom message and provider', () => {
        const error = new AuthenticationError('Invalid API key', { provider: 'openai' });
        expect(error.message).toBe('Invalid API key');
        expect(error.provider).toBe('openai');
    });
});

describe('RateLimitError', () => {
    it('should have correct defaults', () => {
        const error = new RateLimitError();
        expect(error.code).toBe('rate_limit_error');
        expect(error.statusCode).toBe(429);
        expect(error.name).toBe('RateLimitError');
    });

    it('should include retryAfter', () => {
        const error = new RateLimitError('Too many requests', { retryAfter: 60000 });
        expect(error.retryAfter).toBe(60000);
        expect(error.meta?.retryAfter).toBe(60000);
    });
});

describe('InvalidRequestError', () => {
    it('should include param information', () => {
        const error = new InvalidRequestError('Invalid model', { param: 'model' });
        expect(error.code).toBe('invalid_request_error');
        expect(error.statusCode).toBe(400);
        expect(error.param).toBe('model');
    });
});

describe('ProviderNotFoundError', () => {
    it('should include model in message', () => {
        const error = new ProviderNotFoundError('unknown-model');
        expect(error.message).toBe('No provider found for model: unknown-model');
        expect(error.model).toBe('unknown-model');
        expect(error.code).toBe('provider_not_found');
    });
});

describe('ProviderError', () => {
    it('should capture provider details', () => {
        const cause = new Error('Original error');
        const error = new ProviderError('API call failed', {
            provider: 'gemini',
            statusCode: 503,
            cause,
        });

        expect(error.provider).toBe('gemini');
        expect(error.statusCode).toBe(503);
        expect(error.cause).toBe(cause);
    });
});

describe('TimeoutError', () => {
    it('should have correct defaults', () => {
        const error = new TimeoutError();
        expect(error.message).toBe('Request timed out');
        expect(error.code).toBe('timeout_error');
        expect(error.statusCode).toBe(408);
    });
});

describe('NotSupportedError', () => {
    it('should format message without provider', () => {
        const error = new NotSupportedError('Embeddings');
        expect(error.message).toBe('Embeddings is not supported');
    });

    it('should format message with provider', () => {
        const error = new NotSupportedError('Embeddings', { provider: 'anthropic' });
        expect(error.message).toBe('Embeddings is not supported by anthropic');
    });
});

describe('ContentFilterError', () => {
    it('should have correct defaults', () => {
        const error = new ContentFilterError();
        expect(error.code).toBe('content_filter_error');
        expect(error.statusCode).toBe(400);
    });
});

describe('isOneAPIError', () => {
    it('should return true for OneAPIError instances', () => {
        expect(isOneAPIError(new OneAPIError('test', { code: 'test' }))).toBe(true);
        expect(isOneAPIError(new AuthenticationError())).toBe(true);
        expect(isOneAPIError(new RateLimitError())).toBe(true);
    });

    it('should return false for non-OneAPIError', () => {
        expect(isOneAPIError(new Error('test'))).toBe(false);
        expect(isOneAPIError('string error')).toBe(false);
        expect(isOneAPIError(null)).toBe(false);
        expect(isOneAPIError(undefined)).toBe(false);
    });
});

describe('isRetryableError', () => {
    it('should return true for RateLimitError', () => {
        expect(isRetryableError(new RateLimitError())).toBe(true);
    });

    it('should return true for TimeoutError', () => {
        expect(isRetryableError(new TimeoutError())).toBe(true);
    });

    it('should return true for 5xx ProviderError', () => {
        expect(isRetryableError(new ProviderError('test', { provider: 'test', statusCode: 500 }))).toBe(true);
        expect(isRetryableError(new ProviderError('test', { provider: 'test', statusCode: 503 }))).toBe(true);
    });

    it('should return false for 4xx ProviderError', () => {
        expect(isRetryableError(new ProviderError('test', { provider: 'test', statusCode: 400 }))).toBe(false);
        expect(isRetryableError(new ProviderError('test', { provider: 'test', statusCode: 404 }))).toBe(false);
    });

    it('should return false for AuthenticationError', () => {
        expect(isRetryableError(new AuthenticationError())).toBe(false);
    });

    it('should return false for regular Error', () => {
        expect(isRetryableError(new Error('test'))).toBe(false);
    });
});
