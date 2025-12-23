/**
 * One API 交互式聊天 Shell (多模态版)
 * 
 * 这是一个简单的 REPL (Read-Eval-Print Loop) 示例，
 *让您可以在命令行中与 AI 进行实时对话，支持文本、图片和音频。
 * 
 * 使用方法:
 * npx tsx examples/chat-shell.ts
 */

import { OneClient, text, imageBase64, audio, imageUrl, ContentPart } from '@one/sdk';
import * as readline from 'readline';
import * as fs from 'fs';
import * as path from 'path';

// 配置
const SERVER_URL = 'http://localhost:3000';
const API_KEY = 'your-one-api-key';

// 创建客户端
const client = new OneClient({
    baseUrl: SERVER_URL,
    apiKey: API_KEY,
});

// 创建 readline 接口
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log('╔════════════════════════════════════════════════════╗');
console.log('║      💬 One API Chat Shell (Multimodal)            ║');
console.log('║      输入内容开始对话 (输入 /help 查看命令)           ║');
console.log('╚════════════════════════════════════════════════════╝\n');

// 状态
let currentModel = 'gemini-2.5-flash';
let attachments: ContentPart[] = [];

// MIME Type 映射
function getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
        '.mp3': 'audio/mp3',
        '.wav': 'audio/wav',
        '.ogg': 'audio/ogg',
    };
    return mimeTypes[ext] || 'application/octet-stream';
}

async function chat() {
    const attachmentIndicator = attachments.length > 0 ? ` [📎 ${attachments.length}]` : '';
    rl.question(`[${currentModel}${attachmentIndicator}] > `, async (input) => {
        const trimmedInput = input.trim();

        if (!trimmedInput && attachments.length === 0) {
            chat();
            return;
        }

        if (trimmedInput.toLowerCase() === 'exit' || trimmedInput.toLowerCase() === 'quit') {
            console.log('Bye! 👋');
            rl.close();
            return;
        }

        // 命令处理
        if (trimmedInput.startsWith('/')) {
            const [cmd, ...args] = trimmedInput.split(' ');
            const arg = args.join(' ');

            if (cmd === '/model') {
                if (arg) {
                    currentModel = arg;
                    console.log(`✅ 已切换模型为: ${currentModel}\n`);
                } else {
                    console.log(`当前模型: ${currentModel}\n`);
                }
            } else if (cmd === '/image' || cmd === '/img') {
                if (!arg) {
                    console.log('❌ 请提供图片路径 (例如: /image ./test.png)\n');
                } else {
                    try {
                        // 尝试作为本地文件读取
                        const filePath = path.resolve(arg);
                        if (fs.existsSync(filePath)) {
                            const data = fs.readFileSync(filePath, 'base64');
                            const mimeType = getMimeType(filePath);

                            if (!mimeType.startsWith('image/')) {
                                console.log('⚠️ 警告: 这似乎不是一个图片文件。\n');
                            }

                            attachments.push(imageBase64(data, mimeType));
                            console.log(`✅ 已添加图片: ${path.basename(filePath)}\n`);
                        } else if (arg.startsWith('http')) {
                            // 如果是 URL
                            attachments.push(imageUrl(arg));
                            console.log(`✅ 已添加图片 URL\n`);
                        } else {
                            console.log(`❌ 找不到文件: ${arg}\n`);
                        }
                    } catch (err: any) {
                        console.log(`❌ 读取图片失败: ${err.message}\n`);
                    }
                }
            } else if (cmd === '/audio') {
                if (!arg) {
                    console.log('❌ 请提供音频路径 (例如: /audio ./test.mp3)\n');
                } else {
                    try {
                        const filePath = path.resolve(arg);
                        if (fs.existsSync(filePath)) {
                            const data = fs.readFileSync(filePath, 'base64');
                            const ext = path.extname(filePath).toLowerCase().replace('.', '');
                            // 简单的格式推断
                            const format = ext === 'mp3' ? 'mp3' : (ext === 'wav' ? 'wav' : 'mp3');

                            attachments.push(audio(data, format));
                            console.log(`✅ 已添加音频: ${path.basename(filePath)}\n`);
                        } else {
                            console.log(`❌ 找不到文件: ${arg}\n`);
                        }
                    } catch (err: any) {
                        console.log(`❌ 读取音频失败: ${err.message}\n`);
                    }
                }
            } else if (cmd === '/clear') {
                attachments = [];
                console.log('✅ 已清空附件\n');
            } else if (cmd === '/help') {
                console.log('\n命令列表:');
                console.log('  /model <name>   切换模型');
                console.log('  /image <path>   添加图片附件 (支持本地路径或 URL)');
                console.log('  /audio <path>   添加音频附件 (支持本地路径)');
                console.log('  /clear          清空当前附件');
                console.log('  exit            退出程序\n');
            } else {
                console.log(`❌ 未知命令: ${cmd} (输入 /help 查看帮助)\n`);
            }
            chat();
            return;
        }

        // 发送请求
        process.stdout.write('Thinking... ');

        try {
            let messageContent;
            if (attachments.length > 0) {
                messageContent = [text(trimmedInput || '（无文本内容）'), ...attachments];
            } else {
                messageContent = trimmedInput;
            }

            const response = await client.chat.completions.create({
                model: currentModel,
                messages: [{ role: 'user', content: messageContent }],
            });

            // 如果有附件，发送后清空
            if (attachments.length > 0) {
                attachments = [];
            }

            // 清除 "Thinking..."
            readline.cursorTo(process.stdout, 0);
            readline.clearLine(process.stdout, 0);

            console.log(`🤖 ${response.choices[0].message.content}\n`);

            if (response.usage) {
                console.log(`(Tokens: ${response.usage.total_tokens})`);
            }
            console.log('-'.repeat(40) + '\n');

        } catch (error: any) {
            readline.cursorTo(process.stdout, 0);
            readline.clearLine(process.stdout, 0);
            console.log(`❌ 错误: ${error.message}\n`);
        }

        chat();
    });
}

// 检查连接
(async () => {
    try {
        console.log('Connecting to server...');
        await fetch(SERVER_URL + '/v1');
        console.log('✅ Connected!\n');
        chat();
    } catch {
        console.log('❌ 无法连接到服务器。请确保运行了 "pnpm dev"。\n');
        rl.close();
    }
})();
