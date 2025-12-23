/**
 * Logger interface for One API
 * Provides structured logging with configurable levels
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogMeta {
    requestId?: string;
    provider?: string;
    model?: string;
    duration?: number;
    [key: string]: unknown;
}

/**
 * Logger interface that can be implemented by users
 */
export interface Logger {
    debug(message: string, meta?: LogMeta): void;
    info(message: string, meta?: LogMeta): void;
    warn(message: string, meta?: LogMeta): void;
    error(message: string, error?: Error, meta?: LogMeta): void;
}

/**
 * Default console logger implementation
 */
export class ConsoleLogger implements Logger {
    private level: LogLevel;
    private levelPriority: Record<LogLevel, number> = {
        debug: 0,
        info: 1,
        warn: 2,
        error: 3,
    };

    constructor(level: LogLevel = 'info') {
        this.level = level;
    }

    private shouldLog(level: LogLevel): boolean {
        return this.levelPriority[level] >= this.levelPriority[this.level];
    }

    private formatMeta(meta?: LogMeta): string {
        if (!meta || Object.keys(meta).length === 0) return '';
        return ' ' + JSON.stringify(meta);
    }

    debug(message: string, meta?: LogMeta): void {
        if (this.shouldLog('debug')) {
            console.debug(`[DEBUG] ${message}${this.formatMeta(meta)}`);
        }
    }

    info(message: string, meta?: LogMeta): void {
        if (this.shouldLog('info')) {
            console.info(`[INFO] ${message}${this.formatMeta(meta)}`);
        }
    }

    warn(message: string, meta?: LogMeta): void {
        if (this.shouldLog('warn')) {
            console.warn(`[WARN] ${message}${this.formatMeta(meta)}`);
        }
    }

    error(message: string, error?: Error, meta?: LogMeta): void {
        if (this.shouldLog('error')) {
            console.error(`[ERROR] ${message}${this.formatMeta(meta)}`, error || '');
        }
    }
}

/**
 * No-op logger that discards all logs
 */
export class NoopLogger implements Logger {
    debug(_message: string, _meta?: LogMeta): void { }
    info(_message: string, _meta?: LogMeta): void { }
    warn(_message: string, _meta?: LogMeta): void { }
    error(_message: string, _error?: Error, _meta?: LogMeta): void { }
}

/**
 * Default logger instance - can be replaced by users
 */
let defaultLogger: Logger = new ConsoleLogger('info');

/**
 * Set the default logger
 */
export function setDefaultLogger(logger: Logger): void {
    defaultLogger = logger;
}

/**
 * Get the default logger
 */
export function getDefaultLogger(): Logger {
    return defaultLogger;
}
