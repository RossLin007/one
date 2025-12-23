/**
 * One API 基础示例 - 非流式聊天
 * 
 * 运行方式:
 * 1. 启动服务器: pnpm dev (在项目根目录)
 * 2. 运行示例: npx tsx chat.ts
 */

import { OneClient } from '@one/sdk';

// 创建客户端
const client = new OneClient({
    apiKey: 'your-api-key', // 可选，服务器已配置
    baseUrl: 'http://localhost:3000',
});

async function main() {
    console.log('🚀 One API 基础示例\n');
    console.log('='.repeat(50));

    // 1. 列出可用模型
    console.log('\n📋 可用模型列表:');
    try {
        const models = await client.models.list();
        models.data.forEach(model => {
            console.log(`  - ${model.id} (${model.owned_by})`);
        });
    } catch (error) {
        console.log('  (无法获取模型列表，请确保服务器已启动)');
    }

    console.log('\n' + '='.repeat(50));

    // 2. 非流式聊天 - 使用 OpenAI
    console.log('\n💬 非流式聊天 (OpenAI GPT-4):');
    try {
        const response = await client.chat.completions.create({
            model: 'gpt-4',
            messages: [
                { role: 'system', content: '你是一个有帮助的助手。' },
                { role: 'user', content: '用一句话介绍 TypeScript 的主要优势。' },
            ],
            max_tokens: 100,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
        console.log(`  [使用 tokens: ${response.usage?.total_tokens}]`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));

    // 3. 切换到 Claude
    console.log('\n💬 非流式聊天 (Anthropic Claude):');
    try {
        const response = await client.chat.completions.create({
            model: 'claude-3-opus-20240229',
            messages: [
                { role: 'user', content: '用一句话解释什么是函数式编程。' },
            ],
            max_tokens: 100,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));

    // 4. 使用 Gemini
    console.log('\n💬 非流式聊天 (Google Gemini):');
    try {
        const response = await client.chat.completions.create({
            model: 'gemini-2.5-flash',
            messages: [
                { role: 'user', content: '什么是 One API？用一句话回答。' },
            ],
            max_tokens: 100,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));

    // 5. 使用国产模型 - Deepseek
    console.log('\n💬 非流式聊天 (Deepseek):');
    try {
        const response = await client.chat.completions.create({
            model: 'deepseek-chat',
            messages: [
                { role: 'user', content: '请用Python写一个计算斐波那契数列的函数。' },
            ],
            max_tokens: 200,
        });

        console.log(`  助手:\n${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n✅ 示例完成!\n');
}

main().catch(console.error);
