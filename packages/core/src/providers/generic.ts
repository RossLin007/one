/**
 * Generic Provider - Adapter for any OpenAI-compatible provider
 */

import { OpenAIProvider } from './openai.js';
import type { ProviderConfig, ProviderName } from '../types/index.js';

export class GenericProvider extends OpenAIProvider {
    private _name: string;
    private _supportedModels: string[];

    constructor(config: ProviderConfig) {
        super(config);
        this._name = config.name || 'generic';
        // If models are provided in config, use them. Otherwise default to empty array
        // and rely on listModels() or direct invocation if provider permits.
        this._supportedModels = config.models || [];
    }

    get name(): ProviderName {
        return this._name as ProviderName;
    }

    get supportedModels(): string[] {
        return this._supportedModels;
    }

    protected getDefaultBaseUrl(): string {
        // Generic provider usually requires explicit base URL
        return '';
    }

    // Override supportsModel to allow any model if strict validation is disabled
    // or if the model starts with the provider name prefix
    supportsModel(model: string): boolean {
        if (this._supportedModels.length === 0) {
            return true; // If no models configured, assume all are supported (passthrough)
        }
        return super.supportsModel(model);
    }
}
