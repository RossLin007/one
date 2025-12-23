/**
 * Secrets management utilities for One API
 * Provides validation, rotation, and secure handling of API keys and secrets
 */

import { ConfigError } from "./errors.js";

/**
 * Interface for secret configuration
 */
export interface SecretConfig {
  /** The secret value */
  value: string;
  /** Optional expiration time */
  expiresAt?: Date;
  /** Optional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Interface for secret rotation configuration
 */
export interface SecretRotationConfig {
  /** List of secrets to rotate through */
  secrets: SecretConfig[];
  /** Rotation strategy: 'round-robin', 'random', 'failover' */
  strategy: "round-robin" | "random" | "failover";
  /** Current index for round-robin */
  currentIndex?: number;
}

/**
 * Interface for secret management service configuration
 */
export interface SecretManagerConfig {
  /** Type of secret manager: 'env', 'aws-secrets-manager', 'azure-key-vault', etc. */
  type:
    | "env"
    | "aws-secrets-manager"
    | "azure-key-vault"
    | "gcp-secret-manager"
    | string;
  /** Configuration specific to the secret manager */
  config?: Record<string, unknown>;
}

/**
 * Validate that a secret meets basic requirements
 */
export function validateSecret(secret: string | undefined, name: string): void {
  if (secret === undefined) {
    throw new ConfigError(`Missing required secret: ${name}`);
  }
  if (typeof secret !== "string") {
    throw new ConfigError(
      `Invalid secret type for ${name}: expected string, got ${typeof secret}`
    );
  }
  if (secret.trim().length === 0) {
    throw new ConfigError(`Empty secret value for ${name}`);
  }
  // Basic validation - secrets should not be obviously placeholder values
  if (
    secret.toLowerCase().includes("your") &&
    secret.toLowerCase().includes("key")
  ) {
    throw new ConfigError(
      `Invalid secret for ${name}: appears to be a placeholder value`
    );
  }
}

/**
 * Get the current secret from a rotation configuration
 */
export function getRotatedSecret(rotation: SecretRotationConfig): SecretConfig {
  const { secrets, strategy } = rotation;

  if (secrets.length === 0) {
    throw new ConfigError("No secrets available in rotation configuration");
  }

  // Filter out expired secrets
  const validSecrets = secrets.filter(
    (secret) => !secret.expiresAt || secret.expiresAt > new Date()
  );

  if (validSecrets.length === 0) {
    throw new ConfigError("All secrets in rotation have expired");
  }

  switch (strategy) {
    case "round-robin":
      rotation.currentIndex = rotation.currentIndex ?? 0;
      const secret = validSecrets[rotation.currentIndex % validSecrets.length];
      rotation.currentIndex = (rotation.currentIndex + 1) % validSecrets.length;
      return secret;

    case "random":
      return validSecrets[Math.floor(Math.random() * validSecrets.length)];

    case "failover":
      return validSecrets[0]; // Always use the first valid secret

    default:
      throw new ConfigError(`Unknown rotation strategy: ${strategy}`);
  }
}

/**
 * Create a safe error message that doesn't expose secret values
 */
export function createSafeErrorMessage(
  secretName: string,
  error: string
): string {
  // Remove any potential secret values from the error message
  return `Secret validation failed for ${secretName}: ${error.replace(/sk-[a-zA-Z0-9_-]+/g, "[REDACTED]")}`;
}

/**
 * Interface for secrets validation options
 */
export interface SecretsValidationOptions {
  /** List of required secret names */
  required: string[];
  /** Optional secret names that should be validated if present */
  optional?: string[];
  /** Custom validation functions */
  validators?: Record<string, (value: string) => void>;
}

/**
 * Validate a set of secrets
 */
export function validateSecrets(
  secrets: Record<string, string | undefined>,
  options: SecretsValidationOptions
): void {
  const { required, optional = [], validators = {} } = options;

  // Validate required secrets
  for (const name of required) {
    try {
      validateSecret(secrets[name], name);
      // Run custom validator if provided
      if (validators[name]) {
        validators[name](secrets[name]!);
      }
    } catch (error) {
      if (error instanceof ConfigError) {
        throw error;
      }
      throw new ConfigError(
        createSafeErrorMessage(
          name,
          error instanceof Error ? error.message : String(error)
        )
      );
    }
  }

  // Validate optional secrets if present
  for (const name of optional) {
    if (secrets[name] !== undefined) {
      try {
        validateSecret(secrets[name], name);
        if (validators[name]) {
          validators[name](secrets[name]!);
        }
      } catch (error) {
        if (error instanceof ConfigError) {
          throw error;
        }
        throw new ConfigError(
          createSafeErrorMessage(
            name,
            error instanceof Error ? error.message : String(error)
          )
        );
      }
    }
  }
}
