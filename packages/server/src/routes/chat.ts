/**
 * Chat Completions Route - /v1/chat/completions
 * OpenAI-compatible chat completion endpoint with streaming support
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { chatCompletionRequestSchema, validateRequest } from "@one/core";

interface ChatRequestBody {
  Body: unknown;
}

export async function registerChatRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /v1/chat/completions
   * Create a chat completion
   */
  app.post<ChatRequestBody>(
    "/v1/chat/completions",
    {
      schema: {
        description: "创建聊天补全",
        tags: ["Chat"],
        body: {
          type: "object",
          required: ["model", "messages"],
          properties: {
            model: { type: "string", description: "模型 ID" },
            messages: {
              type: "array",
              description: "对话消息列表",
              items: {
                type: "object",
                required: ["role", "content"],
                properties: {
                  role: {
                    type: "string",
                    enum: ["system", "user", "assistant", "tool"],
                    description: "消息角色",
                  },
                  content: { type: "string", description: "消息内容" },
                  reasoning_content: {
                    type: "string",
                    description: "思考过程 (Thinking Mode)",
                  },
                },
              },
            },
            temperature: {
              type: "number",
              minimum: 0,
              maximum: 2,
              description: "采样温度",
            },
            max_tokens: { type: "integer", description: "最大生成 token 数" },
            stream: {
              type: "boolean",
              default: false,
              description: "是否使用流式响应",
            },
            tools: { type: "array", description: "可调用的工具/函数列表" },
            tool_choice: { type: "string", description: "工具选择策略" },
            thinking: {
              type: "object",
              description:
                "思考模式配置 (DeepSeek R1, Claude 3.7+, Gemini 2.5)",
              properties: {
                type: { type: "string", enum: ["enabled"] },
                budget_tokens: {
                  type: "integer",
                  description: "思考 token 预算",
                },
              },
            },
          },
        },
        response: {
          200: {
            description: "聊天补全响应",
            type: "object",
            properties: {
              id: { type: "string" },
              object: { type: "string" },
              created: { type: "integer" },
              model: { type: "string" },
              choices: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    index: { type: "integer" },
                    message: {
                      type: "object",
                      properties: {
                        role: { type: "string" },
                        content: { type: "string" },
                        reasoning_content: {
                          type: "string",
                          description: "思考过程",
                        },
                        tool_calls: { type: "array" },
                      },
                    },
                    finish_reason: { type: "string" },
                  },
                },
              },
              usage: {
                type: "object",
                properties: {
                  prompt_tokens: { type: "integer" },
                  completion_tokens: { type: "integer" },
                  total_tokens: { type: "integer" },
                },
              },
            },
          },
          400: { description: "请求参数错误" },
          404: { description: "模型未找到" },
        },
      },
    },
    async (request: FastifyRequest<ChatRequestBody>, reply: FastifyReply) => {
      // Validate request body
      const validation = validateRequest(
        chatCompletionRequestSchema,
        request.body
      );
      if (!validation.success) {
        return reply.status(400).send(validation.error);
      }
      const body = validation.data;

      try {
        // Get the appropriate provider for this model
        const provider = app.router.getProvider(body.model);

        // Handle streaming response
        if (body.stream) {
          reply.raw.setHeader("Content-Type", "text/event-stream");
          reply.raw.setHeader("Cache-Control", "no-cache");
          reply.raw.setHeader("Connection", "keep-alive");

          const stream = provider.chatCompletionStream(body);

          for await (const chunk of stream) {
            const data = JSON.stringify(chunk);
            reply.raw.write(`data: ${data}\n\n`);
          }

          reply.raw.write("data: [DONE]\n\n");
          reply.raw.end();
          return;
        }

        // Handle non-streaming response
        const response = await provider.chatCompletion(body);
        return reply.send(response);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";

        // Check if it's a "no provider" error
        if (message.includes("No provider found")) {
          return reply.status(404).send({
            error: {
              message,
              type: "invalid_request_error",
              code: "model_not_found",
              param: "model",
            },
          });
        }

        throw error;
      }
    }
  );
}
