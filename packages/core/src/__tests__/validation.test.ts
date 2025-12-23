/**
 * Tests for Zod validation schemas
 */

import { describe, it, expect } from "vitest";
import {
  chatCompletionRequestSchema,
  embeddingRequestSchema,
  modelParamSchema,
  configSchema,
  validateRequest,
} from "../validation.js";

describe("Chat Completion Request Validation", () => {
  it("should validate a valid chat completion request", () => {
    const validRequest = {
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: "Hello" }],
    };

    const result = validateRequest(chatCompletionRequestSchema, validRequest);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.model).toBe("gpt-3.5-turbo");
      expect(result.data.messages).toHaveLength(1);
    }
  });

  it("should reject request without model", () => {
    const invalidRequest = {
      messages: [{ role: "user", content: "Hello" }],
    };

    const result = validateRequest(chatCompletionRequestSchema, invalidRequest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.error.param).toBe("model");
    }
  });

  it("should reject request without messages", () => {
    const invalidRequest = {
      model: "gpt-3.5-turbo",
    };

    const result = validateRequest(chatCompletionRequestSchema, invalidRequest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.error.param).toBe("messages");
    }
  });

  it("should reject request with empty messages array", () => {
    const invalidRequest = {
      model: "gpt-3.5-turbo",
      messages: [],
    };

    const result = validateRequest(chatCompletionRequestSchema, invalidRequest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.error.param).toBe("messages");
    }
  });

  it("should validate request with multimodal content", () => {
    const validRequest = {
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Describe this image:" },
            {
              type: "image_url",
              image_url: { url: "https://example.com/image.png" },
            },
          ],
        },
      ],
    };

    const result = validateRequest(chatCompletionRequestSchema, validRequest);
    expect(result.success).toBe(true);
  });

  it("should validate request with tools", () => {
    const validRequest = {
      model: "gpt-4",
      messages: [{ role: "user", content: "Use the calculator" }],
      tools: [
        {
          type: "function",
          function: {
            name: "calculate",
            description: "Calculate a mathematical expression",
            parameters: { type: "object", properties: {} },
          },
        },
      ],
    };

    const result = validateRequest(chatCompletionRequestSchema, validRequest);
    expect(result.success).toBe(true);
  });
});

describe("Embedding Request Validation", () => {
  it("should validate a valid embedding request with string input", () => {
    const validRequest = {
      model: "text-embedding-ada-002",
      input: "Hello world",
    };

    const result = validateRequest(embeddingRequestSchema, validRequest);
    expect(result.success).toBe(true);
  });

  it("should validate a valid embedding request with array input", () => {
    const validRequest = {
      model: "text-embedding-ada-002",
      input: ["Hello", "world"],
    };

    const result = validateRequest(embeddingRequestSchema, validRequest);
    expect(result.success).toBe(true);
  });

  it("should reject request without model", () => {
    const invalidRequest = {
      input: "Hello world",
    };

    const result = validateRequest(embeddingRequestSchema, invalidRequest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.error.param).toBe("model");
    }
  });

  it("should reject request without input", () => {
    const invalidRequest = {
      model: "text-embedding-ada-002",
    };

    const result = validateRequest(embeddingRequestSchema, invalidRequest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.error.param).toBe("input");
    }
  });
});

describe("Model Parameter Validation", () => {
  it("should validate valid model parameter", () => {
    const validParams = {
      model: "gpt-3.5-turbo",
    };

    const result = validateRequest(modelParamSchema, validParams);
    expect(result.success).toBe(true);
  });

  it("should reject empty model parameter", () => {
    const invalidParams = {
      model: "",
    };

    const result = validateRequest(modelParamSchema, invalidParams);
    expect(result.success).toBe(false);
  });

  it("should reject missing model parameter", () => {
    const invalidParams = {};

    const result = validateRequest(modelParamSchema, invalidParams);
    expect(result.success).toBe(false);
  });
});

describe("Configuration Validation", () => {
  it("should validate a minimal valid config", () => {
    const validConfig = {};

    const result = configSchema.safeParse(validConfig);
    expect(result.success).toBe(true);
  });

  it("should validate a full config", () => {
    const validConfig = {
      apiKey: "test-key",
      port: 3000,
      openai: {
        apiKey: "sk-test",
        baseUrl: "https://api.openai.com",
        models: ["gpt-3.5-turbo"],
      },
      secretManager: {
        type: "aws-secrets-manager",
        config: { region: "us-east-1" },
      },
    };

    const result = configSchema.safeParse(validConfig);
    expect(result.success).toBe(true);
  });

  it("should reject invalid port", () => {
    const invalidConfig = {
      port: "3000", // should be number
    };

    const result = configSchema.safeParse(invalidConfig);
    expect(result.success).toBe(false);
  });
});

describe("Error Formatting", () => {
  it("should format validation errors correctly", () => {
    const invalidRequest = {
      messages: [{ role: "user", content: "Hello" }],
    };

    const result = validateRequest(chatCompletionRequestSchema, invalidRequest);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.error.type).toBe("invalid_request_error");
      expect(result.error.error.code).toBe("invalid_parameter");
      expect(result.error.error.param).toBe("model");
    }
  });
});
