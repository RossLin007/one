/**
 * One API 完整 Demo
 * 
 * 这是一个完整的端到端示例，展示如何：
 * 1. 启动服务器
 * 2. 使用 SDK 调用 API
 * 3. 支持多个 AI 提供商
 * 
 * 使用方法:
 * 
 * 方式一：使用 SDK 连接已运行的服务器
 * ```bash
 * # 终端 1: 启动服务器
 * cd /path/to/one
 * pnpm dev
 * 
 * # 终端 2: 运行 demo
 * npx tsx examples/demo.ts
 * ```
 * 
 * 方式二：直接使用 Core 库（无需服务器）
 * ```bash
 * npx tsx examples/demo.ts --direct
 * ```
 */

import { OneClient } from '@one/sdk';
import { ModelRouter, loadConfig } from '@one/core';

// ========================
// 配置
// ========================
const USE_DIRECT_MODE = process.argv.includes('--direct');
const SERVER_URL = 'http://localhost:3000';

// ========================
// SDK 模式 Demo（连接服务器）
// ========================
async function runSDKDemo() {
    console.log('🌐 SDK 模式 - 连接服务器 ' + SERVER_URL + '\n');

    const client = new OneClient({
        baseUrl: SERVER_URL,
        apiKey: 'your-one-api-key',
    });

    // 测试连接
    console.log('📡 测试连接...');
    try {
        const info = await fetch(SERVER_URL + '/v1').then(r => r.json());
        console.log(`✅ 已连接到 ${info.name} v${info.version}`);
        console.log(`   可用提供商: ${info.providers.join(', ')}\n`);
    } catch {
        console.log('❌ 无法连接到服务器，请先运行 pnpm dev\n');
        return;
    }

    // 示例对话
    await runChatExamples(client);
}

// ========================
// 直接模式 Demo（不需要服务器）
// ========================
async function runDirectDemo() {
    console.log('🔧 直接模式 - 使用 Core 库\n');

    const config = loadConfig();
    const router = new ModelRouter(config);

    console.log(`📋 已配置的提供商: ${router.getAvailableProviders().join(', ')}\n`);

    // 直接调用 Provider
    for (const providerName of router.getAvailableProviders().slice(0, 3)) {
        const provider = router.getProviderByName(providerName);
        if (!provider) continue;

        console.log(`\n💬 测试 ${providerName}:`);
        console.log('-'.repeat(40));

        try {
            const response = await provider.chatCompletion({
                model: provider.supportedModels[0],
                messages: [
                    { role: 'user', content: '你好！简单介绍一下你自己。' }
                ],
                max_tokens: 100,
            });

            console.log(`模型: ${response.model}`);
            console.log(`回复: ${response.choices[0].message.content}`);
        } catch (error: any) {
            console.log(`错误: ${error.message}`);
        }
    }
}

// ========================
// 聊天示例
// ========================
async function runChatExamples(client: OneClient) {
    const models = [
        { name: 'OpenAI GPT-4', model: 'gpt-4' },
        { name: 'Claude 3', model: 'claude-3-opus-20240229' },
        { name: 'Gemini Pro', model: 'gemini-2.5-flash' },
        { name: 'Deepseek', model: 'deepseek-chat' },
        { name: 'Qwen', model: 'qwen-turbo' },
    ];

    for (const { name, model } of models) {
        console.log(`\n💬 ${name} (${model}):`);
        console.log('-'.repeat(40));

        try {
            const response = await client.chat.completions.create({
                model,
                messages: [
                    { role: 'user', content: '用一句话介绍自己的特点。' }
                ],
                max_tokens: 100,
            });

            console.log(`回复: ${response.choices[0].message.content}`);
            if (response.usage) {
                console.log(`Tokens: ${response.usage.total_tokens}`);
            }
        } catch (error: any) {
            console.log(`跳过: ${error.message.substring(0, 50)}...`);
        }
    }

    // 流式示例
    console.log('\n\n🌊 流式响应示例:');
    console.log('='.repeat(40));

    try {
        const stream = await client.chat.completions.create({
            model: 'gpt-4',
            messages: [
                { role: 'user', content: '数数从1到5，每个数字换行。' }
            ],
            stream: true,
            max_tokens: 50,
        });

        process.stdout.write('回复: ');
        for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) process.stdout.write(content);
        }
        console.log('\n');
    } catch (error: any) {
        console.log(`错误: ${error.message}\n`);
    }
}

// ========================
// 主函数
// ========================
async function main() {
    console.log('╔════════════════════════════════════════╗');
    console.log('║      🚀 One API 完整 Demo              ║');
    console.log('║      统一多个 AI 提供商的 API          ║');
    console.log('╚════════════════════════════════════════╝\n');

    if (USE_DIRECT_MODE) {
        await runDirectDemo();
    } else {
        await runSDKDemo();
    }

    console.log('\n✅ Demo 完成!');
    console.log('\n更多信息请查看:');
    console.log('  - README.md');
    console.log('  - examples/basic/chat.ts');
    console.log('  - examples/streaming/stream.ts');
    console.log('  - examples/multimodal/image.ts\n');
}

main().catch(console.error);
