/**
 * Tests for Logger
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ConsoleLogger, NoopLogger, setDefaultLogger, getDefaultLogger } from '../logger.js';

describe('ConsoleLogger', () => {
    let consoleSpy: {
        debug: ReturnType<typeof vi.spyOn>;
        info: ReturnType<typeof vi.spyOn>;
        warn: ReturnType<typeof vi.spyOn>;
        error: ReturnType<typeof vi.spyOn>;
    };

    beforeEach(() => {
        consoleSpy = {
            debug: vi.spyOn(console, 'debug').mockImplementation(() => { }) as any,
            info: vi.spyOn(console, 'info').mockImplementation(() => { }) as any,
            warn: vi.spyOn(console, 'warn').mockImplementation(() => { }) as any,
            error: vi.spyOn(console, 'error').mockImplementation(() => { }) as any,
        };
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('log level filtering', () => {
        it('should log all levels when set to debug', () => {
            const logger = new ConsoleLogger('debug');

            logger.debug('debug message');
            logger.info('info message');
            logger.warn('warn message');
            logger.error('error message');

            expect(consoleSpy.debug).toHaveBeenCalled();
            expect(consoleSpy.info).toHaveBeenCalled();
            expect(consoleSpy.warn).toHaveBeenCalled();
            expect(consoleSpy.error).toHaveBeenCalled();
        });

        it('should filter debug when set to info', () => {
            const logger = new ConsoleLogger('info');

            logger.debug('debug message');
            logger.info('info message');

            expect(consoleSpy.debug).not.toHaveBeenCalled();
            expect(consoleSpy.info).toHaveBeenCalled();
        });

        it('should filter debug and info when set to warn', () => {
            const logger = new ConsoleLogger('warn');

            logger.debug('debug');
            logger.info('info');
            logger.warn('warn');
            logger.error('error');

            expect(consoleSpy.debug).not.toHaveBeenCalled();
            expect(consoleSpy.info).not.toHaveBeenCalled();
            expect(consoleSpy.warn).toHaveBeenCalled();
            expect(consoleSpy.error).toHaveBeenCalled();
        });

        it('should only log errors when set to error', () => {
            const logger = new ConsoleLogger('error');

            logger.debug('debug');
            logger.info('info');
            logger.warn('warn');
            logger.error('error');

            expect(consoleSpy.debug).not.toHaveBeenCalled();
            expect(consoleSpy.info).not.toHaveBeenCalled();
            expect(consoleSpy.warn).not.toHaveBeenCalled();
            expect(consoleSpy.error).toHaveBeenCalled();
        });
    });

    describe('message formatting', () => {
        it('should format message with prefix', () => {
            const logger = new ConsoleLogger('info');
            logger.info('test message');

            expect(consoleSpy.info).toHaveBeenCalledWith('[INFO] test message');
        });

        it('should include meta as JSON', () => {
            const logger = new ConsoleLogger('info');
            logger.info('test', { requestId: '123', provider: 'openai' });

            expect(consoleSpy.info).toHaveBeenCalledWith(
                expect.stringContaining('"requestId":"123"')
            );
        });

        it('should include error in error log', () => {
            const logger = new ConsoleLogger('error');
            const error = new Error('Test error');
            logger.error('Something went wrong', error);

            expect(consoleSpy.error).toHaveBeenCalledWith(
                expect.stringContaining('[ERROR] Something went wrong'),
                error
            );
        });
    });
});

describe('NoopLogger', () => {
    it('should not log anything', () => {
        const consoleSpy = {
            debug: vi.spyOn(console, 'debug').mockImplementation(() => { }),
            info: vi.spyOn(console, 'info').mockImplementation(() => { }),
            warn: vi.spyOn(console, 'warn').mockImplementation(() => { }),
            error: vi.spyOn(console, 'error').mockImplementation(() => { }),
        };

        const logger = new NoopLogger();

        logger.debug('debug');
        logger.info('info');
        logger.warn('warn');
        logger.error('error');

        expect(consoleSpy.debug).not.toHaveBeenCalled();
        expect(consoleSpy.info).not.toHaveBeenCalled();
        expect(consoleSpy.warn).not.toHaveBeenCalled();
        expect(consoleSpy.error).not.toHaveBeenCalled();

        vi.restoreAllMocks();
    });
});

describe('Default logger', () => {
    it('should get and set default logger', () => {
        const originalLogger = getDefaultLogger();
        const customLogger = new NoopLogger();

        setDefaultLogger(customLogger);
        expect(getDefaultLogger()).toBe(customLogger);

        // Restore original
        setDefaultLogger(originalLogger);
    });
});
