/**
 * Embeddings Route - /v1/embeddings
 * OpenAI-compatible embeddings endpoint
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { embeddingRequestSchema, validateRequest } from "@one/core";

interface EmbeddingRequestBody {
  Body: unknown;
}

export async function registerEmbeddingsRoutes(
  app: FastifyInstance
): Promise<void> {
  /**
   * POST /v1/embeddings
   * Create embeddings for text
   */
  app.post<EmbeddingRequestBody>(
    "/v1/embeddings",
    {
      schema: {
        description: "创建文本嵌入",
        tags: ["Embeddings"],
        body: {
          type: "object",
          required: ["model", "input"],
          properties: {
            model: { type: "string", description: "嵌入模型 ID" },
            input: {
              oneOf: [
                { type: "string" },
                { type: "array", items: { type: "string" } },
              ],
              description: "要嵌入的文本",
            },
            encoding_format: { type: "string", enum: ["float", "base64"] },
            dimensions: { type: "integer", description: "嵌入维度" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              object: { type: "string" },
              data: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    object: { type: "string" },
                    index: { type: "integer" },
                    embedding: { type: "array", items: { type: "number" } },
                  },
                },
              },
              model: { type: "string" },
              usage: {
                type: "object",
                properties: {
                  prompt_tokens: { type: "integer" },
                  total_tokens: { type: "integer" },
                },
              },
            },
          },
          400: { description: "请求参数错误" },
        },
      },
    },
    async (
      request: FastifyRequest<EmbeddingRequestBody>,
      reply: FastifyReply
    ) => {
      // Validate request body
      const validation = validateRequest(embeddingRequestSchema, request.body);
      if (!validation.success) {
        return reply.status(400).send(validation.error);
      }
      const body = validation.data;

      try {
        // Get the appropriate provider for this model
        const provider = app.router.getProvider(body.model);

        const response = await provider.createEmbedding(body);
        return reply.send(response);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";

        // Check if it's an "unsupported" error
        if (message.includes("not supported")) {
          return reply.status(400).send({
            error: {
              message,
              type: "invalid_request_error",
              code: "embeddings_not_supported",
              param: "model",
            },
          });
        }

        throw error;
      }
    }
  );
}
