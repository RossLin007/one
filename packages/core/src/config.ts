/**
 * Configuration management for One API
 */

import type { ProviderConfig } from "./types/index.js";
import {
  validateSecrets,
  getRotatedSecret,
  type SecretManagerConfig,
  type SecretRotationConfig,
} from "./secrets.js";
import { ConfigError } from "./errors.js";
import { configSchema } from "./validation.js";

/**
 * Full configuration for One API
 */
import * as fs from "fs";
import * as path from "path";

/**
 * Full configuration for One API
 */
export interface Config {
  /** API key for authenticating requests to One API */
  apiKey?: string;
  /** Server port */
  port?: number;

  /** Provider configurations */
  openai?: ProviderConfig;
  anthropic?: ProviderConfig;
  gemini?: ProviderConfig;
  deepseek?: ProviderConfig;
  qwen?: ProviderConfig;
  glm?: ProviderConfig;
  kimi?: ProviderConfig;

  /** Generic/Custom providers */
  generic?: ProviderConfig[];

  /** Secret management configuration */
  secretManager?: SecretManagerConfig;

  /** Secret rotation configurations per provider */
  secretRotation?: {
    openai?: SecretRotationConfig;
    anthropic?: SecretRotationConfig;
    gemini?: SecretRotationConfig;
    deepseek?: SecretRotationConfig;
    qwen?: SecretRotationConfig;
    glm?: SecretRotationConfig;
    kimi?: SecretRotationConfig;
  };
}

interface ModelsConfig {
  openai?: { models?: string[] };
  anthropic?: { models?: string[] };
  gemini?: { models?: string[] };
  deepseek?: { models?: string[] };
  qwen?: { models?: string[] };
  glm?: { models?: string[] };
  kimi?: { models?: string[] };
  providers?: ProviderConfig[];
  secretRotation?: {
    openai?: SecretRotationConfig;
    anthropic?: SecretRotationConfig;
    gemini?: SecretRotationConfig;
    deepseek?: SecretRotationConfig;
    qwen?: SecretRotationConfig;
    glm?: SecretRotationConfig;
    kimi?: SecretRotationConfig;
  };
  secretManager?: SecretManagerConfig;
}

/**
 * Get API key for a provider, considering rotation if configured
 */
function getProviderApiKey(
  envVar: string,
  rotationConfig?: SecretRotationConfig
): string | undefined {
  if (rotationConfig) {
    try {
      return getRotatedSecret(rotationConfig).value;
    } catch (error) {
      console.warn(`Failed to get rotated secret for ${envVar}:`, error);
      // Fall back to env var
    }
  }
  return process.env[envVar];
}

/**
 * Load configuration from environment variables and optional models.json
 */
export function loadConfig(): Config {
  // Load models.json first to get rotation and manager configs
  let modelsConfig: ModelsConfig | undefined;
  try {
    const potentialPaths = [
      path.resolve(process.cwd(), "models.json"),
      path.resolve(process.cwd(), "../../models.json"), // Fallback for monorepo package execution
    ];

    let configPath = "";
    for (const p of potentialPaths) {
      if (fs.existsSync(p)) {
        configPath = p;
        break;
      }
    }

    if (configPath) {
      const fileContent = fs.readFileSync(configPath, "utf-8");
      modelsConfig = JSON.parse(fileContent);
    }
  } catch (error) {
    console.warn("Failed to load models.json:", error);
  }

  // Basic ENV config
  const config: Config = {
    apiKey: process.env.API_KEY,
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
    secretManager: modelsConfig?.secretManager,
    secretRotation: modelsConfig?.secretRotation,

    openai: getProviderApiKey(
      "OPENAI_API_KEY",
      modelsConfig?.secretRotation?.openai
    )
      ? {
          apiKey: getProviderApiKey(
            "OPENAI_API_KEY",
            modelsConfig?.secretRotation?.openai
          )!,
          baseUrl: process.env.OPENAI_BASE_URL,
        }
      : undefined,

    anthropic: getProviderApiKey(
      "ANTHROPIC_API_KEY",
      modelsConfig?.secretRotation?.anthropic
    )
      ? {
          apiKey: getProviderApiKey(
            "ANTHROPIC_API_KEY",
            modelsConfig?.secretRotation?.anthropic
          )!,
          baseUrl: process.env.ANTHROPIC_BASE_URL,
        }
      : undefined,

    gemini: getProviderApiKey(
      "GEMINI_API_KEY",
      modelsConfig?.secretRotation?.gemini
    )
      ? {
          apiKey: getProviderApiKey(
            "GEMINI_API_KEY",
            modelsConfig?.secretRotation?.gemini
          )!,
          baseUrl: process.env.GEMINI_BASE_URL,
        }
      : undefined,

    deepseek: getProviderApiKey(
      "DEEPSEEK_API_KEY",
      modelsConfig?.secretRotation?.deepseek
    )
      ? {
          apiKey: getProviderApiKey(
            "DEEPSEEK_API_KEY",
            modelsConfig?.secretRotation?.deepseek
          )!,
          baseUrl: process.env.DEEPSEEK_BASE_URL,
        }
      : undefined,

    qwen: getProviderApiKey("QWEN_API_KEY", modelsConfig?.secretRotation?.qwen)
      ? {
          apiKey: getProviderApiKey(
            "QWEN_API_KEY",
            modelsConfig?.secretRotation?.qwen
          )!,
          baseUrl: process.env.QWEN_BASE_URL,
        }
      : undefined,

    glm: getProviderApiKey("GLM_API_KEY", modelsConfig?.secretRotation?.glm)
      ? {
          apiKey: getProviderApiKey(
            "GLM_API_KEY",
            modelsConfig?.secretRotation?.glm
          )!,
          baseUrl: process.env.GLM_BASE_URL,
        }
      : undefined,

    kimi: getProviderApiKey("KIMI_API_KEY", modelsConfig?.secretRotation?.kimi)
      ? {
          apiKey: getProviderApiKey(
            "KIMI_API_KEY",
            modelsConfig?.secretRotation?.kimi
          )!,
          baseUrl: process.env.KIMI_BASE_URL,
        }
      : undefined,
  };

  // Merge static provider models overrides if modelsConfig was loaded
  if (modelsConfig) {
    if (modelsConfig.openai && config.openai)
      config.openai.models = modelsConfig.openai.models;
    if (modelsConfig.anthropic && config.anthropic)
      config.anthropic.models = modelsConfig.anthropic.models;
    if (modelsConfig.gemini && config.gemini)
      config.gemini.models = modelsConfig.gemini.models;
    if (modelsConfig.deepseek && config.deepseek)
      config.deepseek.models = modelsConfig.deepseek.models;
    if (modelsConfig.qwen && config.qwen)
      config.qwen.models = modelsConfig.qwen.models;
    if (modelsConfig.glm && config.glm)
      config.glm.models = modelsConfig.glm.models;
    if (modelsConfig.kimi && config.kimi)
      config.kimi.models = modelsConfig.kimi.models;

    // Load properties for generic/custom providers
    if (modelsConfig.providers) {
      config.generic = modelsConfig.providers.map((p) => ({
        ...p,
        // Allow referencing env vars for keys in JSON (e.g. "$MY_KEY")
        apiKey: p.apiKey?.startsWith("$")
          ? process.env[p.apiKey.substring(1)] || ""
          : p.apiKey,
      }));
    }
  }

  // Validate secrets from environment variables
  try {
    validateSecrets(
      {
        API_KEY: process.env.API_KEY,
        OPENAI_API_KEY: process.env.OPENAI_API_KEY,
        ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
        QWEN_API_KEY: process.env.QWEN_API_KEY,
        GLM_API_KEY: process.env.GLM_API_KEY,
        KIMI_API_KEY: process.env.KIMI_API_KEY,
      },
      {
        required: [], // No secrets are strictly required for basic functionality
        optional: [
          "API_KEY",
          "OPENAI_API_KEY",
          "ANTHROPIC_API_KEY",
          "GEMINI_API_KEY",
          "DEEPSEEK_API_KEY",
          "QWEN_API_KEY",
          "GLM_API_KEY",
          "KIMI_API_KEY",
        ],
        validators: {
          // Add custom validators if needed, e.g., format validation for API keys
        },
      }
    );
  } catch (error) {
    if (error instanceof ConfigError) {
      throw error;
    }
    throw new ConfigError(
      `Secret validation failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }

  // Validate the configuration
  const validation = configSchema.safeParse(config);
  if (!validation.success) {
    throw new ConfigError(
      `Configuration validation failed: ${validation.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")}`
    );
  }

  return config;
}
