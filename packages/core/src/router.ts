/**
 * Model Router - Routes requests to the appropriate provider based on model name
 */

import { BaseProvider } from './providers/base.js';
import { OpenAIProvider } from './providers/openai.js';
import { AnthropicProvider } from './providers/anthropic.js';
import { GeminiProvider } from './providers/gemini.js';
import { DeepseekProvider } from './providers/deepseek.js';
import { QwenProvider } from './providers/qwen.js';
import { GLMProvider } from './providers/glm.js';
import { KimiProvider } from './providers/kimi.js';
import { GenericProvider } from './providers/generic.js';
import type { Config } from './config.js';
import type { ProviderName, Model } from './types/index.js';

/**
 * Model routing configuration
 */
interface ModelRoute {
    prefix: string[];
    provider: ProviderName;
}

/**
 * Default routing rules based on model name prefixes
 */
const DEFAULT_ROUTES: ModelRoute[] = [
    { prefix: ['gpt-', 'o1', 'text-embedding-ada', 'text-embedding-3'], provider: 'openai' },
    { prefix: ['claude-'], provider: 'anthropic' },
    { prefix: ['gemini-'], provider: 'gemini' },
    { prefix: ['deepseek-'], provider: 'deepseek' },
    { prefix: ['qwen'], provider: 'qwen' },
    { prefix: ['glm-', 'codegeex-', 'charglm-'], provider: 'glm' },
    { prefix: ['kimi-', 'moonshot-'], provider: 'kimi' },
];

export class ModelRouter {
    private providers: Map<string, BaseProvider> = new Map();
    private routes: ModelRoute[] = DEFAULT_ROUTES;

    constructor(config: Config) {
        this.initializeProviders(config);
    }

    /**
     * Initialize providers based on available API keys
     */
    private initializeProviders(config: Config): void {
        // Standard providers
        if (config.openai?.apiKey) {
            this.providers.set('openai', new OpenAIProvider(config.openai));
        }
        if (config.anthropic?.apiKey) {
            this.providers.set('anthropic', new AnthropicProvider(config.anthropic));
        }
        if (config.gemini?.apiKey) {
            this.providers.set('gemini', new GeminiProvider(config.gemini));
        }
        if (config.deepseek?.apiKey) {
            this.providers.set('deepseek', new DeepseekProvider(config.deepseek));
        }
        if (config.qwen?.apiKey) {
            this.providers.set('qwen', new QwenProvider(config.qwen));
        }
        if (config.glm?.apiKey) {
            this.providers.set('glm', new GLMProvider(config.glm));
        }
        if (config.kimi?.apiKey) {
            this.providers.set('kimi', new KimiProvider(config.kimi));
        }

        // Generic providers
        if (config.generic) {
            for (const providerConfig of config.generic) {
                const name = providerConfig.name || 'generic';
                this.providers.set(name, new GenericProvider(providerConfig));

                // If the generic provider is meant to override a standard one (e.g. name='openai'), 
                // it naturally overrides it in the Map.
            }
        }
    }

    /**
     * Get provider for a given model name
     * @throws Error if no provider found for the model
     */
    getProvider(model: string): BaseProvider {
        // 1. Check explicit model support first (O(P) where P is number of providers)
        // This allows GenericProvider with specific model lists to take precedence
        for (const provider of this.providers.values()) {
            const isGeneric = provider instanceof GenericProvider;
            const supported = provider.supportedModels;

            // Skip generic catch-all providers in this first pass to avoid premature matching
            if (isGeneric && supported.length === 0) {
                continue;
            }
            if (provider.supportsModel(model)) {
                return provider;
            }
        }

        // 2. Check default prefix routes
        for (const route of this.routes) {
            for (const prefix of route.prefix) {
                if (model.startsWith(prefix)) {
                    const provider = this.providers.get(route.provider);
                    if (provider) {
                        return provider;
                    }
                }
            }
        }

        // 3. Fallback to generic catch-all providers
        for (const provider of this.providers.values()) {
            if (provider instanceof GenericProvider && provider.supportedModels.length === 0) {
                return provider;
            }
        }

        throw new Error(`No provider found for model: ${model}`);
    }


    /**
     * Get a specific provider by name
     */
    getProviderByName(name: string): BaseProvider | undefined {
        return this.providers.get(name);
    }

    /**
     * Get list of all available provider names
     */
    getAvailableProviders(): string[] {
        return Array.from(this.providers.keys());
    }

    /**
    * Check if a specific provider is configured
    */
    hasProvider(name: string): boolean {
        return this.providers.has(name);
    }
    /**
     * List all available models from all providers
     */
    async listAllModels(): Promise<Model[]> {
        const allModels: Model[] = [];
        for (const provider of this.providers.values()) {
            try {
                const models = await provider.listModels();
                allModels.push(...models);
            } catch (error) {
                // Warning: Failed to list models from provider
                console.error(`Failed to list models from provider ${provider.name}`, error);
            }
        }
        return allModels;
    }
}

