/**
 * Models Route - /v1/models
 * OpenAI-compatible models listing endpoint
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { modelParamSchema, validateRequest } from "@one/core";

export async function registerModelsRoutes(
  app: FastifyInstance
): Promise<void> {
  /**
   * GET /v1/models
   * List all available models from all providers
   */
  app.get(
    "/v1/models",
    {
      schema: {
        description: "获取所有可用模型",
        tags: ["Models"],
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
                    id: { type: "string" },
                    object: { type: "string" },
                    created: { type: "integer" },
                    owned_by: { type: "string" },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      try {
        const models = await app.router.listAllModels();

        return reply.send({
          object: "list",
          data: models,
        });
      } catch (error) {
        throw error;
      }
    }
  );

  /**
   * GET /v1/models/:model
   * Retrieve a specific model
   */
  app.get<{ Params: { model: string } }>(
    "/v1/models/:model",
    {
      schema: {
        description: "获取特定模型信息",
        tags: ["Models"],
        params: {
          type: "object",
          properties: {
            model: { type: "string", description: "模型 ID" },
          },
          required: ["model"],
        },
        response: {
          200: {
            type: "object",
            properties: {
              id: { type: "string" },
              object: { type: "string" },
              created: { type: "integer" },
              owned_by: { type: "string" },
            },
          },
          404: { description: "模型未找到" },
        },
      },
    },
    async (
      request: FastifyRequest<{ Params: { model: string } }>,
      reply: FastifyReply
    ) => {
      // Validate params
      const validation = validateRequest(modelParamSchema, request.params);
      if (!validation.success) {
        return reply.status(400).send(validation.error);
      }
      const { model } = validation.data;

      try {
        const allModels = await app.router.listAllModels();
        const foundModel = allModels.find((m) => m.id === model);

        if (!foundModel) {
          return reply.status(404).send({
            error: {
              message: `Model '${model}' not found`,
              type: "invalid_request_error",
              code: "model_not_found",
              param: "model",
            },
          });
        }

        return reply.send(foundModel);
      } catch (error) {
        throw error;
      }
    }
  );
}
