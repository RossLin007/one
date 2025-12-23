/**
 * One API 多模态示例 - 图像理解
 * 
 * 运行方式:
 * 1. 启动服务器: pnpm dev (在项目根目录)
 * 2. 运行示例: npx tsx image.ts
 */

import { OneClient, imageUrl, imageBase64, text } from '@one/sdk';
import * as fs from 'fs';
import * as path from 'path';

const client = new OneClient({
    apiKey: 'your-one-api-key',
    baseUrl: 'http://localhost:3000',
});

async function main() {
    console.log('🖼️ One API 多模态示例\n');
    console.log('='.repeat(50));

    // 1. 使用图片 URL
    console.log('\n📷 图片 URL 理解 (GPT-4 Vision):');
    console.log('-'.repeat(50));

    try {
        const response = await client.chat.completions.create({
            model: 'gpt-4o',
            messages: [
                {
                    role: 'user',
                    content: [
                        text('这张图片里有什么？用中文简短描述。'),
                        imageUrl('https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/PNG_transparency_demonstration_1.png/300px-PNG_transparency_demonstration_1.png'),
                    ],
                },
            ],
            max_tokens: 200,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));

    // 2. 使用 Claude Vision
    console.log('\n📷 Claude Vision:');
    console.log('-'.repeat(50));

    try {
        const response = await client.chat.completions.create({
            model: 'claude-3-opus-20240229',
            messages: [
                {
                    role: 'user',
                    content: [
                        text('描述你看到的图片内容。'),
                        imageUrl('https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png'),
                    ],
                },
            ],
            max_tokens: 200,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));

    // 3. 使用 Gemini Vision
    console.log('\n📷 Gemini Vision:');
    console.log('-'.repeat(50));

    try {
        const response = await client.chat.completions.create({
            model: 'gemini-2.5-flash',
            messages: [
                {
                    role: 'user',
                    content: [
                        text('这是什么图片？'),
                        imageUrl('https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/User_icon_2.svg/220px-User_icon_2.svg.png'),
                    ],
                },
            ],
            max_tokens: 200,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));

    // 4. 使用 Base64 编码图片
    console.log('\n📷 Base64 图片 (本地文件):');
    console.log('-'.repeat(50));

    try {
        // 创建一个简单的测试图片 (1x1 红色像素 PNG)
        const redPixelBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

        const response = await client.chat.completions.create({
            model: 'gpt-4o',
            messages: [
                {
                    role: 'user',
                    content: [
                        text('这是什么颜色的图片？'),
                        imageBase64(redPixelBase64, 'image/png'),
                    ],
                },
            ],
            max_tokens: 100,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n' + '='.repeat(50));

    // 5. 多图片分析
    console.log('\n📷 多图片对比分析:');
    console.log('-'.repeat(50));

    try {
        const response = await client.chat.completions.create({
            model: 'gpt-4o',
            messages: [
                {
                    role: 'user',
                    content: [
                        text('对比这两张图片的异同点。'),
                        imageUrl('https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Python-logo-notext.svg/200px-Python-logo-notext.svg.png'),
                        imageUrl('https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Typescript_logo_2020.svg/200px-Typescript_logo_2020.svg.png'),
                    ],
                },
            ],
            max_tokens: 300,
        });

        console.log(`  助手: ${response.choices[0].message.content}`);
    } catch (error: any) {
        console.log(`  错误: ${error.message}`);
    }

    console.log('\n✅ 多模态示例完成!\n');
}

main().catch(console.error);
