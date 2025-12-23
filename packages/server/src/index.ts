#!/usr/bin/env node
/**
 * One API Server - Entry point
 */

import path from 'path';
import dotenv from 'dotenv';

// Load .env from project root (2 levels up from packages/server)
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
// Load .env from package root (if exists)
dotenv.config();
import { createApp } from './app.js';
import { loadConfig } from '@one/core';

async function main() {
    const config = loadConfig();
    const port = config.port || 3000;

    const app = await createApp(config);

    try {
        await app.listen({ port, host: '0.0.0.0' });
        console.log(`🚀 One API Server running at http://localhost:${port}`);
        console.log(`📚 API Documentation: http://localhost:${port}/v1`);
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
}

main();
