/**
 * Error Handler Middleware
 * Formats errors in OpenAI-compatible format
 */

import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';

/**
 * Global error handler
 */
export function errorHandler(
    error: FastifyError,
    _request: FastifyRequest,
    reply: FastifyReply
): void {
    // Log the error
    console.error('API Error:', error);

    // Determine status code
    const statusCode = error.statusCode || 500;

    // Format error response in OpenAI style
    reply.status(statusCode).send({
        error: {
            message: error.message || 'Internal server error',
            type: statusCode >= 500 ? 'server_error' : 'invalid_request_error',
            code: error.code || null,
            param: null,
        },
    });
}
