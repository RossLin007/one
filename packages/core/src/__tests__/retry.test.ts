/**
 * Tests for retry utility
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { withRetry, createRetryable } from '../retry.js';
import { RateLimitError, AuthenticationError } from '../errors.js';
import { setDefaultLogger, NoopLogger, ConsoleLogger } from '../logger.js';

// Store original logger
let originalLogger: ReturnType<typeof import('../logger.js').getDefaultLogger>;

beforeEach(async () => {
    const { getDefaultLogger } = await import('../logger.js');
    originalLogger = getDefaultLogger();
    setDefaultLogger(new NoopLogger());
});

afterEach(() => {
    if (originalLogger) {
        setDefaultLogger(originalLogger);
    }
});

describe('withRetry', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should succeed on first attempt', async () => {
        const fn = vi.fn().mockResolvedValue('success');

        const result = await withRetry(fn);

        expect(result).toBe('success');
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on retryable error', async () => {
        const fn = vi.fn()
            .mockRejectedValueOnce(new RateLimitError())
            .mockResolvedValue('success');

        const promise = withRetry(fn, { maxRetries: 3 });

        // Fast-forward timers to allow retry
        await vi.runAllTimersAsync();

        const result = await promise;
        expect(result).toBe('success');
        expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should not retry on non-retryable error', async () => {
        const fn = vi.fn().mockRejectedValue(new AuthenticationError());

        await expect(withRetry(fn, { maxRetries: 3 })).rejects.toThrow(AuthenticationError);
        expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should call onRetry callback', async () => {
        const onRetry = vi.fn();
        const error = new RateLimitError();
        const fn = vi.fn()
            .mockRejectedValueOnce(error)
            .mockResolvedValue('success');

        const promise = withRetry(fn, { maxRetries: 3, onRetry });
        await vi.runAllTimersAsync();
        await promise;

        expect(onRetry).toHaveBeenCalledWith(error, 1, expect.any(Number));
    });

    it('should use custom isRetryable function', async () => {
        const fn = vi.fn()
            .mockRejectedValueOnce(new Error('custom retryable'))
            .mockResolvedValue('success');

        const promise = withRetry(fn, {
            maxRetries: 3,
            isRetryable: (err) => err.message === 'custom retryable',
        });

        await vi.runAllTimersAsync();
        const result = await promise;

        expect(result).toBe('success');
        expect(fn).toHaveBeenCalledTimes(2);
    });
});

describe('createRetryable', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should create a retryable version of a function', async () => {
        const originalFn = vi.fn()
            .mockRejectedValueOnce(new RateLimitError())
            .mockResolvedValue('success');

        const retryableFn = createRetryable(originalFn, { maxRetries: 3 });

        const promise = retryableFn('arg1', 'arg2');
        await vi.runAllTimersAsync();
        const result = await promise;

        expect(result).toBe('success');
        expect(originalFn).toHaveBeenCalledWith('arg1', 'arg2');
        expect(originalFn).toHaveBeenCalledTimes(2);
    });
});
