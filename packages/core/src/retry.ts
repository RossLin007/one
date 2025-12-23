/**
 * Retry utility for handling transient failures
 */

import { isRetryableError } from './errors.js';
import { getDefaultLogger } from './logger.js';

export interface RetryOptions {
    /** Maximum number of retry attempts (default: 3) */
    maxRetries?: number;
    /** Initial delay in milliseconds (default: 1000) */
    initialDelay?: number;
    /** Maximum delay in milliseconds (default: 30000) */
    maxDelay?: number;
    /** Backoff multiplier (default: 2) */
    backoffMultiplier?: number;
    /** Whether to add jitter to delays (default: true) */
    jitter?: boolean;
    /** Custom function to determine if error is retryable */
    isRetryable?: (error: Error) => boolean;
    /** Callback when a retry is attempted */
    onRetry?: (error: Error, attempt: number, delay: number) => void;
}

const DEFAULT_OPTIONS: Required<Omit<RetryOptions, 'isRetryable' | 'onRetry'>> = {
    maxRetries: 3,
    initialDelay: 1000,
    maxDelay: 30000,
    backoffMultiplier: 2,
    jitter: true,
};

/**
 * Calculate delay for exponential backoff with optional jitter
 */
function calculateDelay(
    attempt: number,
    options: Required<Omit<RetryOptions, 'isRetryable' | 'onRetry'>>
): number {
    const exponentialDelay = options.initialDelay * Math.pow(options.backoffMultiplier, attempt - 1);
    const cappedDelay = Math.min(exponentialDelay, options.maxDelay);

    if (options.jitter) {
        // Add random jitter between 0% and 25% of the delay
        const jitterFactor = 1 + Math.random() * 0.25;
        return Math.floor(cappedDelay * jitterFactor);
    }

    return cappedDelay;
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Execute a function with retry logic
 * Uses exponential backoff with jitter
 */
export async function withRetry<T>(
    fn: () => Promise<T>,
    options: RetryOptions = {}
): Promise<T> {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const logger = getDefaultLogger();
    const isRetryable = options.isRetryable ?? isRetryableError;

    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= opts.maxRetries + 1; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));

            // Check if we've exhausted retries
            if (attempt > opts.maxRetries) {
                logger.error(`All ${opts.maxRetries} retry attempts failed`, lastError);
                throw lastError;
            }

            // Check if error is retryable
            if (!isRetryable(lastError)) {
                logger.debug(`Error is not retryable, throwing immediately`, { error: lastError.message });
                throw lastError;
            }

            // Calculate delay and wait
            const delay = calculateDelay(attempt, opts);
            logger.warn(`Attempt ${attempt} failed, retrying in ${delay}ms`, {
                error: lastError.message,
                attempt,
                delay,
            });

            // Call onRetry callback if provided
            if (options.onRetry) {
                options.onRetry(lastError, attempt, delay);
            }

            await sleep(delay);
        }
    }

    // This should never be reached, but TypeScript needs it
    throw lastError;
}

/**
 * Create a retryable version of a function
 */
export function createRetryable<T, Args extends unknown[]>(
    fn: (...args: Args) => Promise<T>,
    options: RetryOptions = {}
): (...args: Args) => Promise<T> {
    return (...args: Args) => withRetry(() => fn(...args), options);
}
