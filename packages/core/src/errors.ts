/**
 * Custom Error Types for One API
 * Provides structured error handling for API operations
 */

/**
 * Base error class for all One API errors
 */
export class OneAPIError extends Error {
  /** Error code for programmatic handling */
  public readonly code: string;
  /** HTTP status code if applicable */
  public readonly statusCode?: number;
  /** Provider name if error originated from a provider */
  public readonly provider?: string;
  /** Original error that caused this error */
  public readonly cause?: Error;
  /** Additional metadata about the error */
  public readonly meta?: Record<string, unknown>;

  constructor(
    message: string,
    options: {
      code: string;
      statusCode?: number;
      provider?: string;
      cause?: Error;
      meta?: Record<string, unknown>;
    }
  ) {
    super(message);
    this.name = "OneAPIError";
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.provider = options.provider;
    this.cause = options.cause;
    this.meta = options.meta;

    // Maintain proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Convert error to JSON-serializable object
   */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      provider: this.provider,
      meta: this.meta,
    };
  }
}

/**
 * Error thrown when authentication fails
 */
export class AuthenticationError extends OneAPIError {
  constructor(
    message: string = "Authentication failed",
    options?: { provider?: string; cause?: Error }
  ) {
    super(message, {
      code: "authentication_error",
      statusCode: 401,
      ...options,
    });
    this.name = "AuthenticationError";
  }
}

/**
 * Error thrown when rate limit is exceeded
 */
export class RateLimitError extends OneAPIError {
  /** Time in milliseconds to wait before retrying */
  public readonly retryAfter?: number;

  constructor(
    message: string = "Rate limit exceeded",
    options?: { provider?: string; retryAfter?: number; cause?: Error }
  ) {
    super(message, {
      code: "rate_limit_error",
      statusCode: 429,
      provider: options?.provider,
      cause: options?.cause,
      meta: options?.retryAfter
        ? { retryAfter: options.retryAfter }
        : undefined,
    });
    this.name = "RateLimitError";
    this.retryAfter = options?.retryAfter;
  }
}

/**
 * Error thrown when the request is invalid
 */
export class InvalidRequestError extends OneAPIError {
  /** Parameter that caused the error */
  public readonly param?: string;

  constructor(
    message: string,
    options?: { param?: string; provider?: string; cause?: Error }
  ) {
    super(message, {
      code: "invalid_request_error",
      statusCode: 400,
      provider: options?.provider,
      cause: options?.cause,
      meta: options?.param ? { param: options.param } : undefined,
    });
    this.name = "InvalidRequestError";
    this.param = options?.param;
  }
}

/**
 * Error thrown when a provider is not found for a model
 */
export class ProviderNotFoundError extends OneAPIError {
  /** Model that was requested */
  public readonly model: string;

  constructor(model: string) {
    super(`No provider found for model: ${model}`, {
      code: "provider_not_found",
      statusCode: 404,
      meta: { model },
    });
    this.name = "ProviderNotFoundError";
    this.model = model;
  }
}

/**
 * Error thrown when a provider returns an error
 */
export class ProviderError extends OneAPIError {
  constructor(
    message: string,
    options: {
      provider: string;
      statusCode?: number;
      cause?: Error;
      meta?: Record<string, unknown>;
    }
  ) {
    super(message, {
      code: "provider_error",
      ...options,
    });
    this.name = "ProviderError";
  }
}

/**
 * Error thrown when a request times out
 */
export class TimeoutError extends OneAPIError {
  constructor(
    message: string = "Request timed out",
    options?: { provider?: string }
  ) {
    super(message, {
      code: "timeout_error",
      statusCode: 408,
      ...options,
    });
    this.name = "TimeoutError";
  }
}

/**
 * Error thrown when a feature is not supported
 */
export class NotSupportedError extends OneAPIError {
  constructor(feature: string, options?: { provider?: string }) {
    super(
      `${feature} is not supported${options?.provider ? ` by ${options.provider}` : ""}`,
      {
        code: "not_supported",
        statusCode: 501,
        ...options,
        meta: { feature },
      }
    );
    this.name = "NotSupportedError";
  }
}

/**
 * Error thrown when API content is blocked or filtered
 */
export class ContentFilterError extends OneAPIError {
  constructor(
    message: string = "Content was filtered due to policy violations",
    options?: { provider?: string; cause?: Error }
  ) {
    super(message, {
      code: "content_filter_error",
      statusCode: 400,
      ...options,
    });
    this.name = "ContentFilterError";
  }
}

/**
 * Error thrown when configuration is invalid or missing required values
 */
export class ConfigError extends OneAPIError {
  constructor(
    message: string,
    options?: { cause?: Error; meta?: Record<string, unknown> }
  ) {
    super(message, {
      code: "config_error",
      statusCode: 500,
      ...options,
    });
    this.name = "ConfigError";
  }
}

/**
 * Check if an error is a One API error
 */
export function isOneAPIError(error: unknown): error is OneAPIError {
  return error instanceof OneAPIError;
}

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: unknown): boolean {
  if (error instanceof RateLimitError) return true;
  if (error instanceof TimeoutError) return true;
  if (error instanceof ProviderError) {
    // 5xx errors are typically retryable
    return error.statusCode !== undefined && error.statusCode >= 500;
  }
  return false;
}
