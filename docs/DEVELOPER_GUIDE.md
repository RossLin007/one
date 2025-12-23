# One API Developer Guide

This document is designed to provide a comprehensive understanding of the One API codebase for developers and AI assistants. It covers architecture, core concepts, and extension patterns.

## 1. System Architecture

One API is a monorepo built with `pnpm` workspaces, consisting of three main packages:

1.  **`@one/core`** (`packages/core`)
    *   **Responsibility**: Contains the business logic, provider adapters, type definitions, and configuration management.
    *   **Key Components**: `ModelRouter`, `BaseProvider` (and implementations), `ConfigLoader`.
    *   **Dependency**: No dependencies on server or sdk.

2.  **`@one/server`** (`packages/server`)
    *   **Responsibility**: The HTTP API layer (Fastify). Handles routing, authentication, and request handling.
    *   **Key Components**: `FastifyInstance`, `Routes` (`chat`, `models`, `embeddings`).
    *   **Dependency**: Depends on `@one/core`.

3.  **`@one/sdk`** (`packages/sdk`)
    *   **Responsibility**: A TypeScript client library for consuming the API. Matches OpenAI's SDK signature.
    *   **Key Components**: `OneClient`, `StreamingChat`.
    *   **Dependency**: Independent (dev-dependency on core for types).

## 2. Core Concepts

### 2.1 Model Routing (`ModelRouter`)
*   **Location**: `packages/core/src/router.ts`
*   **Function**: Determines which `Provider` instance handles a request based on the `model` ID.
*   **Logic**:
    1.  Checks exact match in dynamic `models.json` configuration.
    2.  Checks static provider support (`provider.supportedModels`).
    3.  Checks model prefixes (e.g., `gpt-` -> OpenAI, `claude-` -> Anthropic).
    4.  Falls back to `GenericProvider` if configured.

### 2.2 Provider Adapter Pattern (`BaseProvider`)
*   **Location**: `packages/core/src/providers/base.ts`
*   **Concept**: All AI providers must extend `BaseProvider`.
*   **Contract**:
    *   `chatCompletion(request)`: Returns `ChatCompletionResponse`.
    *   `chatCompletionStream(request)`: Returns `AsyncIterable<ChatCompletionChunk>`.
    *   `createEmbedding(request)`: Returns `EmbeddingResponse`.
*   **Standardization**: Providers must convert their native request/response formats to/from the OpenAI-compatible types defined in `packages/core/src/types`.

### 2.3 Unified Types
*   **Location**: `packages/core/src/types/`
*   **Philosophy**: We use OpenAI's format as the lingua franca. All internal logic uses these types (`ChatCompletionRequest`, `ChatMessage`, etc.).

### 2.4 Multimodal Support
*   **Implementation**: Handled in `convertContentToParts` within each provider.
*   **Format**: OpenAI-style `content` array with `type: 'text' | 'image_url' | 'input_audio'`.
*   **Helpers**: `@one/sdk` and `@one/core` export helpers like `text()`, `imageUrl()`, `audio()` to simplify payload construction.

## 3. Request Lifecycle

**Flow: `POST /v1/chat/completions`**

1.  **Server Layer** (`packages/server/src/routes/chat.ts`):
    *   Receives HTTP request.
    *   Validates body (schema check).
    *   Calls `app.router.getProvider(body.model)`.

2.  **Router Layer** (`packages/core/src/router.ts`):
    *   Returns the initialized Provider instance (e.g., `GeminiProvider`).

3.  **Provider Layer** (`packages/core/src/providers/gemini.ts`):
    *   `chatCompletion(request)` is called.
    *   **Conversion**: Transforms OpenAI `messages` -> Gemini `contents`.
    *   **Execution**: Calls Google GenAI SDK.
    *   **Normalization**: Transforms Gemini response -> OpenAI `ChatCompletionResponse`.

4.  **Response**:
    *   Server sends JSON response to client.

## 4. How to Add a New Provider

To add a new provider (e.g., "Meta Llama" via separate API):

1.  **Create Provider Class**:
    *   Create `packages/core/src/providers/llama.ts`.
    *   Extend `BaseProvider`.
    *   Implement `chatCompletion` and `chatCompletionStream`.

2.  **Register in Router**:
    *   Update `packages/core/src/router.ts`.
    *   Import new provider.
    *   Add to `this.providers` map in `setupProviders()`.

3.  **Update Config**:
    *   Update `packages/core/src/config.ts` to load `LLAMA_API_KEY`.
    *   Update `.env.example`.

4.  **Export**:
    *   Export from `packages/core/src/index.ts`.

## 5. Development Workflow

### Prerequisites
*   Node.js v18+
*   pnpm

### Commands
*   `pnpm install`: Install dependencies.
*   `pnpm build`: Build all packages (required after core changes).
*   `pnpm dev`: Start the server in watch mode.
*   `pnpm test`: Run tests.

### Verification
*   **Test Script**: `npx tsx examples/openai-compatibility.ts`
*   **Manual**: `npx tsx examples/chat-shell.ts`

## 6. Coding Standards

*   **TypeScript**: Strict mode enabled. No `any` unless absolutely necessary (and casted heavily).
*   **Error Handling**: Throw custom errors from `@one/core/src/errors.ts`.
*   **Logging**: Use the Logger from `@one/core/src/logger.ts`, avoiding `console.log` in library code.

---
*Generated for Claude Code & Developers*
