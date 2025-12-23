# One API 使用示例

本目录包含 One API 的完整使用示例。

## 示例列表

### 1. 基础示例 (`basic/`)
- 非流式聊天
- 模型列表

### 2. 流式示例 (`streaming/`)
- SSE 流式响应
- 实时打印

### 3. 多模态示例 (`multimodal/`)
- 图像理解
- 多种内容类型

## 运行示例

```bash
# 1. 配置环境变量
cp .env.example .env
# 编辑 .env 填入 API keys

# 2. 启动服务器
pnpm dev

# 3. 在另一个终端运行示例
cd examples/basic
npx tsx chat.ts
```
