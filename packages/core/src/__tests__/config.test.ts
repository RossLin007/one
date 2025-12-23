/**
 * Tests for Core config module
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { loadConfig } from "../config.js";
import { ConfigError } from "../errors.js";

describe("loadConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset process.env for each test
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should load empty config when no env vars set", () => {
    delete process.env.API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.DEEPSEEK_API_KEY;
    delete process.env.QWEN_API_KEY;
    delete process.env.GLM_API_KEY;
    delete process.env.KIMI_API_KEY;

    const config = loadConfig();

    expect(config.apiKey).toBeUndefined();
    expect(config.openai).toBeUndefined();
    expect(config.anthropic).toBeUndefined();
    expect(config.gemini).toBeUndefined();
  });

  it("should load API_KEY", () => {
    process.env.API_KEY = "test-api-key";

    const config = loadConfig();

    expect(config.apiKey).toBe("test-api-key");
  });

  it("should load PORT with default", () => {
    delete process.env.PORT;

    const config = loadConfig();

    expect(config.port).toBe(3000);
  });

  it("should parse PORT from env", () => {
    process.env.PORT = "8080";

    const config = loadConfig();

    expect(config.port).toBe(8080);
  });

  it("should load OpenAI config", () => {
    process.env.OPENAI_API_KEY = "sk-openai-key";
    process.env.OPENAI_BASE_URL = "https://custom.openai.com/v1";

    const config = loadConfig();

    expect(config.openai).toEqual({
      apiKey: "sk-openai-key",
      baseUrl: "https://custom.openai.com/v1",
      models: [
        "gpt-4",
        "gpt-4-turbo",
        "gpt-4o",
        "gpt-4o-mini",
        "gpt-3.5-turbo",
        "o1-preview",
        "o1-mini",
      ],
    });
  });

  it("should load Anthropic config", () => {
    process.env.ANTHROPIC_API_KEY = "sk-ant-key";

    const config = loadConfig();

    expect(config.anthropic).toEqual({
      apiKey: "sk-ant-key",
      baseUrl: undefined,
      models: [
        "claude-3-5-sonnet-20241022",
        "claude-3-5-haiku-20241022",
        "claude-3-opus-20240229",
        "claude-3-sonnet-20240229",
        "claude-3-haiku-20240307",
      ],
    });
  });

  it("should load Gemini config", () => {
    process.env.GEMINI_API_KEY = "gemini-key";

    const config = loadConfig();

    expect(config.gemini).toEqual({
      apiKey: "gemini-key",
      baseUrl: undefined,
      models: [
        "gemini-2.5-pro",
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
      ],
    });
  });

  it("should load Deepseek config", () => {
    process.env.DEEPSEEK_API_KEY = "deepseek-key";

    const config = loadConfig();

    expect(config.deepseek).toEqual({
      apiKey: "deepseek-key",
      baseUrl: undefined,
      models: ["deepseek-chat", "deepseek-coder", "deepseek-reasoner"],
    });
  });

  it("should load Qwen config", () => {
    process.env.QWEN_API_KEY = "qwen-key";

    const config = loadConfig();

    expect(config.qwen).toEqual({
      apiKey: "qwen-key",
      baseUrl: undefined,
      models: ["qwen-turbo", "qwen-plus", "qwen-max", "qwen-long"],
    });
  });

  it("should load GLM config", () => {
    process.env.GLM_API_KEY = "glm-key";
    process.env.GLM_BASE_URL = "https://custom.glm.cn";

    const config = loadConfig();

    expect(config.glm).toEqual({
      apiKey: "glm-key",
      baseUrl: "https://custom.glm.cn",
      models: [
        "glm-4",
        "glm-4-plus",
        "glm-4-air",
        "glm-4-flash",
        "glm-4v",
        "codegeex-4",
      ],
    });
  });

  it("should load Kimi config", () => {
    process.env.KIMI_API_KEY = "kimi-key";

    const config = loadConfig();

    expect(config.kimi).toEqual({
      apiKey: "kimi-key",
      baseUrl: undefined,
      models: [
        "moonshot-v1-8k",
        "moonshot-v1-32k",
        "moonshot-v1-128k",
        "kimi-k1.5-turbo",
        "kimi-k1.5-preview",
      ],
    });
  });

  it("should load multiple providers", () => {
    process.env.OPENAI_API_KEY = "openai";
    process.env.ANTHROPIC_API_KEY = "anthropic";
    process.env.GEMINI_API_KEY = "gemini";

    const config = loadConfig();

    expect(config.openai?.apiKey).toBe("openai");
    expect(config.anthropic?.apiKey).toBe("anthropic");
    expect(config.gemini?.apiKey).toBe("gemini");
  });

  it("should throw ConfigError for invalid API key format", () => {
    process.env.OPENAI_API_KEY = ""; // Empty string

    expect(() => loadConfig()).toThrow(ConfigError);
    expect(() => loadConfig()).toThrow("Empty secret value for OPENAI_API_KEY");
  });

  it("should throw ConfigError for placeholder API key", () => {
    process.env.OPENAI_API_KEY = "your-openai-api-key-here";

    expect(() => loadConfig()).toThrow(ConfigError);
    expect(() => loadConfig()).toThrow(
      "Invalid secret for OPENAI_API_KEY: appears to be a placeholder value"
    );
  });

  it("should handle valid API keys without issues", () => {
    process.env.OPENAI_API_KEY = "sk-valid-looking-key";

    const config = loadConfig();

    expect(config.openai?.apiKey).toBe("sk-valid-looking-key");
  });
});
