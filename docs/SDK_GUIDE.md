# One SDK 使用指南

One SDK 是 One API 的官方 TypeScript/JavaScript 客户端，提供 OpenAI 兼容的接口，支持前端和后端使用。

## 安装

```bash
# npm
npm install @one/sdk

# pnpm
pnpm add @one/sdk

# yarn
yarn add @one/sdk
```

## 快速开始

```typescript
import { OneClient } from '@one/sdk';

const client = new OneClient({
  apiKey: 'your-api-key',
  baseUrl: 'http://localhost:3000', // 可选，默认 localhost:3000
});

// 发送消息
const response = await client.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: '你好！' }],
});

console.log(response.choices[0].message.content);
```

---

## 基础用法

### 1. 非流式调用

```typescript
const response = await client.chat.completions.create({
  model: 'claude-3-sonnet',
  messages: [
    { role: 'system', content: '你是一个有帮助的助手。' },
    { role: 'user', content: '介绍一下人工智能' },
  ],
  temperature: 0.7,
  max_tokens: 1000,
});

console.log(response.choices[0].message.content);
console.log('Token 使用:', response.usage);
```

### 2. 流式调用

```typescript
const stream = await client.chat.completions.create({
  model: 'gemini-2.5-flash',
  messages: [{ role: 'user', content: '讲一个故事' }],
  stream: true,
});

for await (const chunk of stream) {
  const content = chunk.choices[0]?.delta?.content;
  if (content) {
    process.stdout.write(content);
  }
}
```

### 3. 使用 StreamingChat 助手

```typescript
const chat = client.createStreamingChat({
  model: 'deepseek-chat',
  systemPrompt: '你是一个编程专家。',
});

await chat.send('如何用 Python 实现快速排序？', {
  onContent: (content) => process.stdout.write(content),
  onComplete: (fullContent) => console.log('\n--- 完成 ---'),
  onError: (error) => console.error('错误:', error),
});
```

---

## 高级功能

### 1. 思考模式 (Thinking Mode)

支持 DeepSeek R1、Claude 3.7+、Gemini 2.5 的深度推理能力。

```typescript
const response = await client.chat.completions.create({
  model: 'deepseek-reasoner', // 或 'claude-3-7-sonnet', 'gemini-2.5-flash'
  messages: [
    { role: 'user', content: '证明：存在无穷多个素数' },
  ],
  thinking: {
    type: 'enabled',
    budget_tokens: 4096, // 思考 token 预算
  },
});

// 获取思考过程
console.log('思考过程:', response.choices[0].message.reasoning_content);

// 获取最终答案
console.log('答案:', response.choices[0].message.content);
```

#### 流式获取思考过程

```typescript
const stream = await client.chat.completions.create({
  model: 'claude-3-7-sonnet',
  messages: [{ role: 'user', content: '分析这道数学题...' }],
  thinking: { type: 'enabled', budget_tokens: 2048 },
  stream: true,
});

for await (const chunk of stream) {
  // 思考过程
  const thinking = chunk.choices[0]?.delta?.reasoning_content;
  if (thinking) {
    console.log('[思考]', thinking);
  }
  
  // 最终回答
  const content = chunk.choices[0]?.delta?.content;
  if (content) {
    console.log('[回答]', content);
  }
}
```

### 2. 函数调用 (Tool Use)

```typescript
const tools = [
  {
    type: 'function' as const,
    function: {
      name: 'get_weather',
      description: '获取指定城市的天气信息',
      parameters: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: '城市名称，如 "北京"',
          },
          unit: {
            type: 'string',
            enum: ['celsius', 'fahrenheit'],
            description: '温度单位',
          },
        },
        required: ['location'],
      },
    },
  },
];

const response = await client.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: '北京今天天气怎么样？' }],
  tools,
  tool_choice: 'auto',
});

// 检查是否有工具调用
if (response.choices[0].message.tool_calls) {
  for (const toolCall of response.choices[0].message.tool_calls) {
    console.log('调用函数:', toolCall.function.name);
    console.log('参数:', toolCall.function.arguments);
    
    // 执行函数并返回结果
    const result = await executeFunction(
      toolCall.function.name,
      JSON.parse(toolCall.function.arguments)
    );
    
    // 将结果发送回模型
    const followUp = await client.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'user', content: '北京今天天气怎么样？' },
        response.choices[0].message,
        {
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        },
      ],
    });
    
    console.log('最终回答:', followUp.choices[0].message.content);
  }
}
```

### 3. 多模态 (图片/文件/音频)

```typescript
import { text, imageUrl, imageBase64, audio } from '@one/sdk';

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
        imageBase64(base64ImageData, 'image/png'),
      ],
    },
  ],
});

// 使用音频
const response3 = await client.chat.completions.create({
  model: 'gemini-2.5-flash',
  messages: [
    {
      role: 'user',
      content: [
        text('这段音频说了什么？'),
        audio(base64AudioData, 'mp3'),
      ],
    },
  ],
});
```

---

## 前端使用示例

### React + TypeScript

```tsx
import { useState } from 'react';
import { OneClient } from '@one/sdk';

const client = new OneClient({
  apiKey: 'your-api-key',
  baseUrl: 'http://localhost:3000',
});

function ChatComponent() {
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;
    
    setLoading(true);
    setMessages(prev => [...prev, `用户: ${input}`]);
    
    try {
      // 流式响应
      const stream = await client.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: input }],
        stream: true,
      });

      let assistantMessage = '';
      setMessages(prev => [...prev, `助手: `]);

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        assistantMessage += content;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = `助手: ${assistantMessage}`;
          return newMessages;
        });
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
      setInput('');
    }
  };

  return (
    <div>
      <div>{messages.map((msg, i) => <p key={i}>{msg}</p>)}</div>
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        disabled={loading}
      />
      <button onClick={sendMessage} disabled={loading}>
        发送
      </button>
    </div>
  );
}
```

### Vue 3 + Composition API

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { OneClient } from '@one/sdk';

const client = new OneClient({
  apiKey: 'your-api-key',
  baseUrl: 'http://localhost:3000',
});

const messages = ref<string[]>([]);
const input = ref('');
const loading = ref(false);

async function sendMessage() {
  if (!input.value.trim()) return;
  
  loading.value = true;
  messages.value.push(`用户: ${input.value}`);
  
  try {
    const response = await client.chat.completions.create({
      model: 'claude-3-sonnet',
      messages: [{ role: 'user', content: input.value }],
    });
    
    messages.value.push(`助手: ${response.choices[0].message.content}`);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    loading.value = false;
    input.value = '';
  }
}
</script>

<template>
  <div>
    <div v-for="(msg, i) in messages" :key="i">{{ msg }}</div>
    <input v-model="input" :disabled="loading" @keyup.enter="sendMessage" />
    <button @click="sendMessage" :disabled="loading">发送</button>
  </div>
</template>
```

---

## Node.js 后端示例

### Express 集成

```typescript
import express from 'express';
import { OneClient } from '@one/sdk';

const app = express();
app.use(express.json());

const client = new OneClient({
  apiKey: process.env.ONE_API_KEY!,
  baseUrl: process.env.ONE_API_URL || 'http://localhost:3000',
});

// AI 聊天接口
app.post('/api/chat', async (req, res) => {
  try {
    const { message, model = 'gpt-4o' } = req.body;
    
    const response = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: message }],
    });
    
    res.json({
      reply: response.choices[0].message.content,
      usage: response.usage,
    });
  } catch (error) {
    res.status(500).json({ error: 'AI 服务错误' });
  }
});

// SSE 流式接口
app.post('/api/chat/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const { message, model = 'gpt-4o' } = req.body;
    
    const stream = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: message }],
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }
    
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    res.write(`data: ${JSON.stringify({ error: 'AI 服务错误' })}\n\n`);
    res.end();
  }
});

app.listen(8080, () => {
  console.log('Server running on http://localhost:8080');
});
```

---

## 模型管理

```typescript
// 列出所有可用模型
const models = await client.models.list();
console.log('可用模型:', models.data.map(m => m.id));

// 获取特定模型信息
const model = await client.models.retrieve('gpt-4o');
console.log('模型信息:', model);
```

---

## 文本嵌入

```typescript
const embedding = await client.embeddings.create({
  model: 'text-embedding-ada-002',
  input: '这是一段测试文本',
});

console.log('嵌入向量:', embedding.data[0].embedding);
console.log('维度:', embedding.data[0].embedding.length);
```

---

## 错误处理

```typescript
import { OneClient } from '@one/sdk';

const client = new OneClient({
  apiKey: 'your-api-key',
  baseUrl: 'http://localhost:3000',
  timeout: 30000, // 30 秒超时
});

try {
  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: 'Hello' }],
  });
} catch (error) {
  if (error instanceof Error) {
    if (error.message.includes('401')) {
      console.error('认证失败：请检查 API Key');
    } else if (error.message.includes('429')) {
      console.error('请求频率过高');
    } else if (error.message.includes('model_not_found')) {
      console.error('模型不存在');
    } else {
      console.error('其他错误:', error.message);
    }
  }
}
```

---

## 类型导出

SDK 导出了所有必要的 TypeScript 类型：

```typescript
import type {
  // 消息相关
  ChatMessage,
  MessageRole,
  MessageContent,
  ContentPart,
  
  // 请求/响应
  ChatCompletionOptions,
  ChatCompletionResponse,
  ChatCompletionChunk,
  ChatChoice,
  ChatDelta,
  
  // 工具调用
  Tool,
  ToolCall,
  ToolChoice,
  
  // 其他
  TokenUsage,
  Model,
  ModelsResponse,
  EmbeddingOptions,
  EmbeddingResponse,
  APIError,
} from '@one/sdk';
```

---

## 环境变量配置

推荐使用环境变量管理敏感信息：

```bash
# .env
ONE_API_KEY=sk-your-api-key
ONE_API_URL=https://api.your-domain.com
```

```typescript
import { OneClient } from '@one/sdk';

const client = new OneClient({
  apiKey: process.env.ONE_API_KEY!,
  baseUrl: process.env.ONE_API_URL,
});
```

---

## 更多资源

- [OpenAPI 规范](/docs/openapi.yaml) - 完整的 API 规范文档
- [能力矩阵](/docs/CAPABILITY_MATRIX.md) - 各提供商功能支持情况
- [开发者指南](/docs/DEVELOPER_GUIDE.md) - 项目开发指南
- [GitHub 仓库](https://github.com/one-api/one) - 源代码和 Issue 追踪
