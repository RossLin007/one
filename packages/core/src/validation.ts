/**
 * Zod validation schemas for One API requests and configuration
 */

import { z } from "zod";

// Message role enum
const messageRoleSchema = z.enum([
  "system",
  "user",
  "assistant",
  "tool",
  "developer",
]);

// Content part schemas
const textContentPartSchema = z.object({
  type: z.literal("text"),
  text: z.string(),
});

const imageUrlContentPartSchema = z.object({
  type: z.literal("image_url"),
  image_url: z.object({
    url: z.string(),
    detail: z.enum(["auto", "low", "high"]).optional(),
  }),
});

const imageContentPartSchema = z.object({
  type: z.literal("image"),
  data: z.string(),
  media_type: z.string(),
});

const fileContentPartSchema = z.object({
  type: z.literal("file"),
  file: z.object({
    file_id: z.string().optional(),
    url: z.string().optional(),
    data: z.string().optional(),
    media_type: z.string().optional(),
    filename: z.string().optional(),
  }),
});

const audioContentPartSchema = z.object({
  type: z.literal("audio"),
  audio: z.object({
    data: z.string(),
    format: z.string(),
  }),
});

const contentPartSchema = z.union([
  textContentPartSchema,
  imageUrlContentPartSchema,
  imageContentPartSchema,
  fileContentPartSchema,
  audioContentPartSchema,
]);

const messageContentSchema = z.union([
  z.string(),
  z.array(contentPartSchema),
  z.null(),
]);

// Tool schemas
const toolCallSchema = z.object({
  id: z.string(),
  type: z.literal("function"),
  function: z.object({
    name: z.string(),
    arguments: z.string(),
  }),
});

const toolSchema = z.object({
  type: z.literal("function"),
  function: z.object({
    name: z.string(),
    description: z.string().optional(),
    parameters: z.object({}).passthrough().optional(),
  }),
});

const toolChoiceSchema = z.union([
  z.literal("none"),
  z.literal("auto"),
  z.literal("required"),
  z.object({
    type: z.literal("function"),
    function: z.object({
      name: z.string(),
    }),
  }),
]);

// Chat message schema
const chatMessageSchema = z.object({
  role: messageRoleSchema,
  content: messageContentSchema,
  name: z.string().optional(),
  tool_calls: z.array(toolCallSchema).optional(),
  tool_call_id: z.string().optional(),
  reasoning_content: z.string().optional(),
});

// Chat completion request schema
export const chatCompletionRequestSchema = z.object({
  model: z.string().min(1, "model is required"),
  messages: z
    .array(chatMessageSchema)
    .min(1, "messages is required and must be a non-empty array"),
  temperature: z.number().min(0).max(2).optional(),
  top_p: z.number().optional(),
  n: z.number().optional(),
  stream: z.boolean().optional(),
  stop: z.union([z.string(), z.array(z.string())]).optional(),
  max_tokens: z.number().optional(),
  presence_penalty: z.number().optional(),
  frequency_penalty: z.number().optional(),
  logit_bias: z.record(z.string(), z.number()).optional(),
  user: z.string().optional(),
  tools: z.array(toolSchema).optional(),
  tool_choice: toolChoiceSchema.optional(),
  response_format: z
    .object({
      type: z.enum(["text", "json_object"]),
    })
    .optional(),
  thinking: z
    .object({
      type: z.literal("enabled"),
      budget_tokens: z.number().optional(),
    })
    .optional(),
});

// Embedding request schema
export const embeddingRequestSchema = z.object({
  model: z.string().min(1, "model is required"),
  input: z.union([z.string(), z.array(z.string())]),
  encoding_format: z.enum(["float", "base64"]).optional(),
  dimensions: z.number().optional(),
  user: z.string().optional(),
});

// Model parameter schema for GET /v1/models/:model
export const modelParamSchema = z.object({
  model: z.string().min(1, "model is required"),
});

// Provider config schema
const providerConfigSchema = z.object({
  apiKey: z.string().optional(),
  baseUrl: z.string().optional(),
  models: z.array(z.string()).optional(),
});

// Config schema
export const configSchema = z.object({
  apiKey: z.string().optional(),
  port: z.number().optional(),
  openai: providerConfigSchema.optional(),
  anthropic: providerConfigSchema.optional(),
  gemini: providerConfigSchema.optional(),
  deepseek: providerConfigSchema.optional(),
  qwen: providerConfigSchema.optional(),
  glm: providerConfigSchema.optional(),
  kimi: providerConfigSchema.optional(),
  generic: z.array(providerConfigSchema).optional(),
  secretManager: z
    .object({
      type: z.string(),
      config: z.object({}).passthrough(),
    })
    .optional(),
  secretRotation: z
    .object({
      openai: z
        .object({
          type: z.string(),
          config: z.object({}).passthrough(),
        })
        .optional(),
      anthropic: z
        .object({
          type: z.string(),
          config: z.object({}).passthrough(),
        })
        .optional(),
      gemini: z
        .object({
          type: z.string(),
          config: z.object({}).passthrough(),
        })
        .optional(),
      deepseek: z
        .object({
          type: z.string(),
          config: z.object({}).passthrough(),
        })
        .optional(),
      qwen: z
        .object({
          type: z.string(),
          config: z.object({}).passthrough(),
        })
        .optional(),
      glm: z
        .object({
          type: z.string(),
          config: z.object({}).passthrough(),
        })
        .optional(),
      kimi: z
        .object({
          type: z.string(),
          config: z.object({}).passthrough(),
        })
        .optional(),
    })
    .optional(),
});

/**
 * Validation error formatter for OpenAI-compatible errors
 */
export function formatValidationError(error: z.ZodError): {
  error: {
    message: string;
    type: "invalid_request_error";
    code: "invalid_parameter";
    param: string;
  };
} {
  const firstError = error.issues[0];
  const param = firstError.path.join(".");

  return {
    error: {
      message: firstError.message,
      type: "invalid_request_error",
      code: "invalid_parameter",
      param: param || "unknown",
    },
  };
}

/**
 * Validate data against a schema and return formatted error if invalid
 */
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
):
  | { success: true; data: T }
  | { success: false; error: ReturnType<typeof formatValidationError> } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  } else {
    return { success: false, error: formatValidationError(result.error) };
  }
}
