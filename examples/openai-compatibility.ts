/**
 * One API OpenAI SDK Compatibility Test
 * 
 * Verifies that the official OpenAI Node.js SDK works correctly with One API.
 * 
 * Usage:
 * npx tsx examples/openai-compatibility.ts
 */

import OpenAI from 'openai';

const client = new OpenAI({
    apiKey: 'your-one-api-key', // One API key
    baseURL: 'http://localhost:3000/v1', // One API endpoint
});

async function main() {
    console.log('🧪 Testing OpenAI SDK Compatibility...\n');

    try {
        console.log('1. Fetching Model List...');
        const models = await client.models.list();
        console.log(`   ✅ Success! Found ${models.data.length} models.`);
        console.log('   Models:', models.data.map(m => m.id).join(', '));

        console.log('\n2. Testing Chat Completion (Gemini 2.5 Flash)...');
        const chatCompletion = await client.chat.completions.create({
            messages: [{ role: 'user', content: 'Say "Hello from OpenAI SDK!"' }],
            model: 'gemini-2.5-flash',
        });

        console.log(`   ✅ Response: "${chatCompletion.choices[0].message.content}"`);

        console.log('\n3. Testing Streaming...');
        const stream = await client.chat.completions.create({
            model: 'gemini-2.5-flash', // Use known working model
            messages: [{ role: 'user', content: 'Count to 3.' }],
            stream: true,
        });

        process.stdout.write('   ✅ Stream output: ');
        for await (const chunk of stream) {
            process.stdout.write(chunk.choices[0]?.delta?.content || '');
        }
        console.log('\n');

        console.log('🎉 Compatibility Test Passed!');

    } catch (error: any) {
        console.error('\n❌ Test Failed:', error);
    }
}

main();
