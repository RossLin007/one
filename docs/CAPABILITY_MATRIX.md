# AI Provider Capability Matrix

This document summarizes the capabilities of each AI provider integrated (or planned) with One API.

| Provider | Model | Function Calling | Thinking Mode | Web Search | Notes |
|---|---|:---:|:---:|:---:|---|
| **OpenAI** | GPT-4o, GPT-4-turbo | ✅ | ❌ | ❌ | Standard models, excellent function/tool support |
| | o1, o1-mini | ✅ | ✅ (`reasoning_tokens`) | ❌ | "Reasoning tokens" are billed but not visible in response |
| **Anthropic** | Claude 3.5 Sonnet/Haiku | ✅ | ✅ (`extended_thinking`) | ✅ (API) | `extended_thinking` available in Claude 3.7; Web Search API (March 2025) |
| | Claude 3 Opus | ✅ | ❌ | ❌ | Strong general model |
| **Google** | Gemini 2.5 Flash/Pro | ✅ | ✅ (`thinking_budget`) | ✅ (Grounding) | "Grounding with Google Search" for real-time data |
| | Gemini 2.0 Flash | ✅ | ❌ | ✅ | Early thinking model |
| **DeepSeek** | deepseek-chat | ✅ | ❌ | ❌ | OpenAI-compatible API |
| | deepseek-reasoner (R1) | ✅ | ✅ (`reasoning_content`) | ❌ | Chain-of-thought reasoning in response |
| **Qwen** | Qwen-Max, Qwen-Plus | ✅ | ❌ | ✅ (`search_strategy`) | Web search via `enable_search` param |
| | Qwen3-Max-Thinking | ✅ | ✅ (`enable_thinking`) | ✅ | Hybrid thinking/non-thinking mode |
| **Zhipu GLM** | GLM-4, GLM-4-Plus | ✅ | ❌ | ✅ (`search_std/pro`) | Web search as tool call |
| | GLM-4.5 | ✅ | ✅ (`thinking.type`) | ✅ | Hybrid thinking mode |
| **Moonshot Kimi** | moonshot-v1-* | ✅ | ❌ | ✅ (`$web_search`) | Built-in web search tool |
| | kimi-k2-* | ✅ | ✅ | ✅ | Agentic search & reasoning |

---

## API Field Mapping (Verified from Official Docs)

### Thinking Mode
| Provider | Request Parameter | Response Field | Notes |
|---|---|---|---|
| OpenAI o1/o3/GPT-5 | `reasoning.effort: "low"\|"medium"\|"high"\|"none"` | `usage.reasoning_tokens` (billed, not visible) | Reasoning tokens occupy context window |
| Claude 3.5/3.7 | `thinking: { type: "enabled", budget_tokens: N }` | `content[].type: "thinking"` with `thinking` text | Minimum 1024 tokens, counts towards max_tokens |
| Gemini 2.5 | `thinkingBudget: N` (0=disabled, -1=dynamic) | `candidates[].thinkingMetadata` | Range 0-32768 tokens per model |
| DeepSeek R1 | `model: "deepseek-reasoner"` | `message.reasoning_content` | Chain-of-thought in response |
| Qwen3 | `enable_thinking: true` | (embedded in content) | Hybrid thinking mode |
| GLM-4.5 | `thinking.type: "active"` | (embedded in content) | Hybrid thinking mode |

### Function Calling (Tool Use)
| Provider | Request Parameters | Response Field | Notes |
|---|---|---|---|
| OpenAI | `tools: [{ type: "function", name, description, parameters }]`, `tool_choice` | `output[].type: "function_call"` with `name`, `arguments`, `call_id` | Use `function_call_output` to return results |
| Claude | `tools: [{ name, description, input_schema }]`, `tool_choice` | `content[].type: "tool_use"` with `id`, `name`, `input` | Use `tool_result` block to return results |
| Gemini | `tools: [{ functionDeclarations: [...] }]` | `candidates[].content.parts[].functionCall` with `name`, `args` | Use `FunctionResponse` to return results |
| DeepSeek/Qwen/GLM/Kimi | OpenAI-compatible: `tools`, `tool_choice` | `message.tool_calls` | OpenAI SDK compatible |

### Web Search / Grounding
| Provider | Request Parameter | Response Field | Notes |
|---|---|---|---|
| Gemini | `tools: [{ googleSearch: {} }]` | `groundingMetadata` with sources | Model auto-decides when to search |
| Claude | `tools: [{ type: "web_search", name: "web_search" }]` | `content[].type: "server_tool_use"` | Web search API (2025) |
| Qwen | `enable_search: true`, `search_strategy: "turbo"\|"max"` | Citations in content | Integrated search |
| GLM | `tools: [{ type: "web_search" }]` | Search results in tool response | `search_std` or `search_pro` |
| Kimi | `tools: [{ type: "builtin_function", function: { name: "$web_search" } }]` | Search results in tool response | Built-in web search |


---

## Implementation Priority for One API

### Phase 1: Function Calling (P0)
- [ ] Pass `tools` and `tool_choice` parameters to all providers
- [ ] Return `tool_calls` in response for OpenAI/DeepSeek/Qwen/GLM/Kimi
- [ ] Convert Anthropic `tool_use` to OpenAI format
- [ ] Convert Gemini `functionCall` to OpenAI format

### Phase 2: Thinking Mode (P1)
- [ ] Add `reasoning_content` field to `ChatMessage` type
- [ ] Support `deepseek-reasoner` reasoning output
- [ ] Add `thinking_budget` parameter for Gemini 2.5
- [ ] Add `enable_thinking` parameter for Qwen3

### Phase 3: Web Search (P2)
- [ ] Add `web_search` tool support for Gemini (Grounding)
- [ ] Add `enable_search` parameter for Qwen
- [ ] Add built-in web search tool for GLM/Kimi

---

*Last Updated: 2024-12-20*
