/**
 * Authentication Middleware
 * Validates API key in Authorization header
 */

import { FastifyRequest, FastifyReply } from 'fastify';
import { KeyManager } from '../services/key-manager.js';

/**
 * Paths that don't require authentication
 */
const PUBLIC_PATHS = ['/health', '/v1'];
const PUBLIC_PREFIXES = ['/docs'];

/**
 * Create authentication middleware
 */
export function authMiddleware(keyManager: KeyManager) {
    return async function authenticate(
        request: FastifyRequest,
        reply: FastifyReply
    ): Promise<void> {
        // Skip auth for public paths
        if (PUBLIC_PATHS.includes(request.url)) {
            return;
        }

        // Skip auth for public prefixes (like /docs/*)
        for (const prefix of PUBLIC_PREFIXES) {
            if (request.url.startsWith(prefix)) {
                return;
            }
        }

        // Get authorization header
        const authHeader = request.headers.authorization;

        // If in no-auth mode (no keys configured), allow if valid or skip check?
        // KeyManager.validate returns true if size === 0.
        // But if keys are configured, we MUST have a header.
        // KeyManager doesn't expose "checkIfAuthRequired".
        // Let's modify logic slightly:

        // If keys are configured but no header -> 401
        // If keys are NOT configured -> allow (validate returns true)

        // We need to know if auth is required to give specific "missing header" error vs "invalid key".
        // But for simplicity, we can just try to extract token. 
        // If no token and auth is required, validate('') will fail.

        let token = '';
        if (authHeader) {
            const match = authHeader.match(/^Bearer\s+(.+)$/i);
            if (match) {
                token = match[1];
            }
        }

        if (!keyManager.validate(token)) {
            // Differentiate missing vs invalid?
            // If token is empty and auth failed, it means auth was required but missing.
            if (!token) {
                // Check if it was because of missing header or bad format
                if (!authHeader) {
                    reply.status(401).send({
                        error: {
                            message: 'Missing Authorization header',
                            type: 'invalid_request_error',
                            code: 'missing_authorization',
                            param: null,
                        },
                    });
                    return;
                } else {
                    reply.status(401).send({
                        error: {
                            message: 'Invalid Authorization header format. Expected: Bearer <token>',
                            type: 'invalid_request_error',
                            code: 'invalid_authorization_format',
                            param: null,
                        },
                    });
                    return;
                }
            }

            // Token present but invalid
            reply.status(401).send({
                error: {
                    message: 'Invalid API key',
                    type: 'invalid_request_error',
                    code: 'invalid_api_key',
                    param: null,
                },
            });
            return;
        }

        // Track usage (at least request count)
        if (token) {
            keyManager.trackUsage(token);
        }
    };
}
