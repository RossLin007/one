import * as fs from 'fs';
import * as path from 'path';

/**
 * API Key Management Service
 * Handles key validation and usage tracking
 */

export interface KeyUsage {
    requests: number;
    tokens: number;
    lastUsed: number;
}

interface PersistentData {
    keys: string[];
    usages: Record<string, KeyUsage>;
}

export class KeyManager {
    private keys: Set<string> = new Set();
    private usages: Map<string, KeyUsage> = new Map();
    private persistencePath: string;

    constructor(initialKey?: string) {
        this.persistencePath = path.resolve(process.cwd(), 'data/keys.json');

        // Ensure data directory exists
        const dataDir = path.dirname(this.persistencePath);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }

        // Load data from file
        this.loadData();

        // Add initial key if not present (and valid)
        if (initialKey && !this.keys.has(initialKey)) {
            this.keys.add(initialKey);
        }

        // Add env keys
        const envKeys = process.env.ONE_API_KEYS;
        if (envKeys) {
            envKeys.split(',').forEach(k => {
                const trimmed = k.trim();
                if (trimmed) this.keys.add(trimmed);
            });
        }

        // Save merged keys back to file (optional, but good for keeping sync)
        this.saveData();

        console.log(`Loaded ${this.keys.size} API keys from persistence and env.`);
    }

    private loadData() {
        if (fs.existsSync(this.persistencePath)) {
            try {
                const data: PersistentData = JSON.parse(fs.readFileSync(this.persistencePath, 'utf-8'));
                if (data.keys) {
                    data.keys.forEach(k => this.keys.add(k));
                }
                if (data.usages) {
                    Object.entries(data.usages).forEach(([key, usage]) => {
                        this.usages.set(key, usage);
                    });
                }
            } catch (err) {
                console.error('Failed to load key data:', err);
            }
        }
    }

    private saveData() {
        try {
            const data: PersistentData = {
                keys: Array.from(this.keys),
                usages: Object.fromEntries(this.usages)
            };
            fs.writeFileSync(this.persistencePath, JSON.stringify(data, null, 2));
        } catch (err) {
            console.error('Failed to save key data:', err);
        }
    }

    /**
     * Validate an API key
     */
    validate(key: string): boolean {
        // If no keys are configured, all keys are valid (or none, depending on policy)
        // Previous logic was: if !config.apiKey, return; (valid)
        // So if keys are empty, we consider it "no auth mode".
        if (this.keys.size === 0) return true;

        return this.keys.has(key);
    }

    /**
     * Track usage for a key
     */
    trackUsage(key: string, tokens: number = 0) {
        if (this.keys.size > 0 && !this.keys.has(key)) return;

        const current = this.usages.get(key) || { requests: 0, tokens: 0, lastUsed: 0 };
        current.requests++;
        current.tokens += tokens;
        current.lastUsed = Date.now();
        this.usages.set(key, current);

        // Save periodically or check if necessary (here simple sync save on every request for MVP safety)
        // In prod, use debounce or db.
        this.saveData();
    }

    /**
     * Get usage stats
     */
    getUsage(key: string): KeyUsage | undefined {
        return this.usages.get(key);
    }
}
