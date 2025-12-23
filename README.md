# One API

<p align="center">
  <strong>统一 AI API 聚合服务 | Unified AI API Gateway</strong>
</p>

<p align="center">
  使用 OpenAI 兼容的接口，调用多个 AI 提供商的 API
</p>

---

## ✨ 特性

- 🔀 **统一接口** - 使用 OpenAI 兼容的 API 调用所有主流 AI 服务
- 🚀 **流式响应** - 支持 SSE 流式输出，实时获取 AI 响应
- 🧠 **思考模式** - 支持 DeepSeek R1、Claude 3.7+ 等模型的 Thinking Mode
- 🛠️ **函数调用** - 统一的 Function Calling (Tool Use) 支持
- 🔐 **安全认证** - 支持多 API Key 管理及使用统计
- 🛡️ **速率限制** - 内置请求速率限制防滥用
- 📦 **TypeScript SDK** - 提供类型安全的前端 SDK
- 🎯 **自动路由** - 根据模型名称自动选择对应的 AI 提供商
- 🖼️ **多模态支持** - 支持图片、文件和音频内容

## 🤖 支持的 AI 提供商

| 提供商 | 模型前缀 | 状态 |
|--------|---------|------|
| OpenAI | `gpt-*`, `o1*` | ✅ |
| Anthropic | `claude-*` | ✅ |
| Google Gemini | `gemini-*` | ✅ |
| Deepseek | `deepseek-*` | ✅ |
| 通义千问 | `qwen*` | ✅ |
| 智谱 GLM | `glm-*`, `codegeex-*` | ✅ |
| Kimi | `kimi-*`, `moonshot-*` | ✅ |

## 📦 项目结构

```
one/
├── packages/
│   ├── core/       # 核心库 - 类型定义和提供商适配器
│   ├── server/     # API 服务器 - Fastify + OpenAI 兼容端点
│   └── sdk/        # TypeScript SDK - 前端客户端
└── docs/           # 文档
```

## 🚀 快速开始

### 安装依赖

```bash
pnpm install
```

### 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，填入你的 API Keys
# ONE_API_KEYS="key1,key2,key3" # 逗号分隔的允许访问 API Keys 列表
```

### 启动开发服务器

```bash
pnpm dev
```

服务器将在 `http://localhost:3000` 启动。

### 使用 API

```bash
# 测试 Chat Completion
curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer your-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'

# 获取模型列表
curl http://localhost:3000/v1/models \
  -H "Authorization: Bearer your-api-key"
```

## 📖 API 文档

### 端点

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/health` | 健康检查 |
| GET | `/v1` | API 信息 |
| GET | `/v1/models` | 获取所有可用模型 |
| GET | `/v1/models/:model` | 获取特定模型信息 |
| POST | `/v1/chat/completions` | 创建聊天补全 |
| POST | `/v1/embeddings` | 创建文本嵌入 |

### Chat Completion 请求示例

```json
{
  "model": "gpt-4",
  "messages": [
    {"role": "system", "content": "You are a helpful assistant."},
    {"role": "user", "content": "Hello!"}
  ],
  "temperature": 0.7,
  "max_tokens": 1000,
  "stream": false
}
```

### 流式响应

设置 `stream: true` 将返回 SSE 流式响应：

```
data: {"id":"chatcmpl-xxx","object":"chat.completion.chunk",...}

data: {"id":"chatcmpl-xxx","object":"chat.completion.chunk",...}

data: [DONE]
```

## 🔧 SDK 使用

### 安装

```bash
pnpm add @one/sdk
```

### 基本使用

```typescript
import { OneClient } from '@one/sdk';

const client = new OneClient({
  apiKey: 'your-api-key',
  baseUrl: 'http://localhost:3000',
});

// 非流式调用
const response = await client.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: 'Hello!' }],
});
console.log(response.choices[0].message.content);

// 流式调用
const stream = await client.chat.completions.create({
  model: 'claude-3-sonnet',
  messages: [{ role: 'user', content: 'Tell me a story' }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content || '');
}
```

### 使用 StreamingChat 助手

```typescript
const chat = client.createStreamingChat({
  model: 'gemini-1.5-pro',
  systemPrompt: 'You are a helpful assistant.',
});

await chat.send('Hello!', {
  onContent: (content) => process.stdout.write(content),
  onComplete: (fullContent) => console.log('\n--- Done ---'),
  onError: (error) => console.error('Error:', error),
});
```

### 多模态使用 (图片对话)

```typescript
import { OneClient, imageUrl, imageBase64, text } from '@one/sdk';

const client = new OneClient({
  apiKey: 'your-api-key',
  baseUrl: 'http://localhost:3000',
});

// 使用图片 URL
const response = await client.chat.completions.create({
  model: 'gpt-4o',
  messages: [
    {
      role: 'user',
      content: [
        text('这张图片里有什么？'),
        imageUrl('https://example.com/image.jpg'),
      ],
    },
  ],
});

// 使用 Base64 编码图片
const response2 = await client.chat.completions.create({
  model: 'gemini-2.5-flash',
  messages: [
    {
      role: 'user',
      content: [
        text('描述这张图片'),
        imageBase64(base64Data, 'image/png'),
      ],
    },
  ],
});
```

### 思考模式 (Thinking Mode)

```typescript
const response = await client.chat.completions.create({
  model: 'claude-3-7-sonnet', // 或 deepseek-reasoner
  messages: [{ role: 'user', content: 'Solve this tricky math problem...' }],
  thinking: {
    type: 'enabled',
    budget_tokens: 2048
  }
});

// 获取思考过程
console.log('Thinking:', response.choices[0].message.reasoning_content);
// 获取最终答案
console.log('Answer:', response.choices[0].message.content);
```

### 函数调用 (Tool Use)

```typescript
const tools = [
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: 'Get current weather',
      parameters: {
        type: 'object',
        properties: {
          location: { type: 'string' }
        },
        required: ['location']
      }
    }
  }
];

const response = await client.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Beijing weather?' }],
  tools: tools,
});

if (response.choices[0].message.tool_calls) {
  const toolCall = response.choices[0].message.tool_calls[0];
  console.log('Function:', toolCall.function.name);
  console.log('Args:', toolCall.function.arguments);
}
```

## 🛠️ 开发

### 构建所有包

```bash
pnpm build
```

### 运行测试

```bash
pnpm test
```

### 代码格式化

```bash
pnpm format
```

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！
