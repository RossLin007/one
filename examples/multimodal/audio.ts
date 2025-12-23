/**
 * One API 多模态示例 - 音频处理
 * 
 * 运行方式:
 * 1. 启动服务器: pnpm dev
 * 2. 运行示例: npx tsx examples/multimodal/audio.ts
 */

import { OneClient, audio, text } from '@one/sdk';
import * as fs from 'fs';
import * as path from 'path';

const client = new OneClient({
    apiKey: 'your-api-key',
    baseUrl: 'http://localhost:3000',
});

async function main() {
    console.log('🎤 One API 多模态示例 - 音频\n');
    console.log('='.repeat(50));

    console.log('\n🔉 音频理解 (Gemini 2.5 Flash):');
    console.log('-'.repeat(50));

    try {
        // 创建一个简单的测试音频 (或者如果存在真实音频文件，读取它)
        // 这里为了示例可以运行，我们需要一个 base64 音频
        // 由于无法直接生成有效音频，这里仅展示代码逻辑
        // 请替换为真实的 base64 音频数据

        console.log('📝 提示: 此示例需要真实的音频文件。');
        console.log('请修改代码中的 audioData 变量为真实的音频 Base64 数据或读取本地音频文件。');

        const audioData = 'UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; // 空 WAV header

        // 演示代码结构
        /*
        const response = await client.chat.completions.create({
            model: 'gemini-2.5-flash',
            messages: [
                {
                    role: 'user',
                    content: [
                        text('这段音频里在说什么？请总结。'),
                        {
                            type: 'audio',
                            audio: {
                                data: audioData,
                                format: 'wav',
                            }
                        }
                    ],
                },
            ],
            max_tokens: 200,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
        */

        console.log('代码示例已准备就绪，请填入真实音频数据后取消注释运行。');

    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n✅ 示例完成!\n');
}

main().catch(console.error);
