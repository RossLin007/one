/**
 * One API 流式示例 - SSE 流式响应
 * 
 * 运行方式:
 * 1. 启动服务器: pnpm dev (在项目根目录)
 * 2. 运行示例: npx tsx stream.ts
 */

import { OneClient, ChatMessage } from '@one/sdk';

const client = new OneClient({
    apiKey: 'your-api-key',
    baseUrl: 'http://localhost:3000',
});

async function main() {
    console.log('🌊 One API 流式响应示例\n');
    console.log('='.repeat(50));

    // 1. 基础流式响应
    console.log('\n💬 流式聊天 (实时打印每个 token):');
    console.log('-'.repeat(50));

    try {
        const stream = await client.chat.completions.create({
            model: 'gemini-2.5-flash',
            messages: [
                { role: 'user', content: '写一首关于编程的短诗，4行。' },
            ],
            stream: true,
            max_tokens: 200,
        });

        process.stdout.write('  助手: ');

        for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) {
                process.stdout.write(content);
            }
        }

        console.log('\n');
    } catch (error: any) {
        console.log(`  错误: ${error.message}\n`);
    }

    console.log('='.repeat(50));

    // 2. 使用 StreamingChat 辅助类
    console.log('\n💬 使用 StreamingChat 辅助类:');
    console.log('-'.repeat(50));

    try {
        const streamingChat = client.createStreamingChat({
            model: 'gemini-2.5-flash',
        });

        // 发送消息并实时获取响应
        const fullResponse = await streamingChat.send(
            '解释一下什么是"流式响应"，用50字以内。',
            {
                onContent: (token) => {
                    process.stdout.write(token);
                },
            }
        );

        console.log('\n');
        console.log(`  [完整响应长度: ${fullResponse.length} 字符]`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}\n`);
    }

    console.log('\n' + '='.repeat(50));

    // 3. 多轮对话流式
    console.log('\n💬 多轮对话流式示例:');
    console.log('-'.repeat(50));

    try {
        const messages: ChatMessage[] = [
            { role: 'system', content: '你是一个简洁的助手，每次回答不超过20字。' },
            { role: 'user', content: '你好！' },
        ];

        // 第一轮
        console.log('\n  用户: 你好！');
        process.stdout.write('  助手: ');

        let assistantReply = '';
        const stream1 = await client.chat.completions.create({
            model: 'gemini-2.5-flash',
            messages,
            stream: true,
        });

        for await (const chunk of stream1) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) {
                process.stdout.write(content);
                assistantReply += content;
            }
        }
        console.log();

        // 添加助手回复到历史
        messages.push({ role: 'assistant' as const, content: assistantReply });
        messages.push({ role: 'user' as const, content: '给我讲个笑话' });

        // 第二轮
        console.log('  用户: 给我讲个笑话');
        process.stdout.write('  助手: ');

        const stream2 = await client.chat.completions.create({
            model: 'gemini-2.5-flash',
            messages,
            stream: true,
        });

        for await (const chunk of stream2) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) {
                process.stdout.write(content);
            }
        }
        console.log('\n');
    } catch (error: any) {
        console.log(`  错误: ${error.message}\n`);
    }

    console.log('✅ 流式示例完成!\n');
}

main().catch(console.error);
