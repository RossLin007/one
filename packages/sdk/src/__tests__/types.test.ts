/**
 * Tests for SDK types and helper functions
 */

import { describe, it, expect } from 'vitest';
import {
    text,
    imageUrl,
    imageBase64,
    file,
    audio,
} from '../types.js';

describe('Content helper functions', () => {
    describe('text', () => {
        it('should create text content part', () => {
            const result = text('Hello, world!');
            expect(result).toEqual({
                type: 'text',
                text: 'Hello, world!',
            });
        });

        it('should handle empty string', () => {
            const result = text('');
            expect(result).toEqual({
                type: 'text',
                text: '',
            });
        });
    });

    describe('imageUrl', () => {
        it('should create image_url content part', () => {
            const result = imageUrl('https://example.com/image.png');
            expect(result).toEqual({
                type: 'image_url',
                image_url: {
                    url: 'https://example.com/image.png',
                },
            });
        });

        it('should include detail option', () => {
            const result = imageUrl('https://example.com/image.png', 'high');
            expect(result).toEqual({
                type: 'image_url',
                image_url: {
                    url: 'https://example.com/image.png',
                    detail: 'high',
                },
            });
        });
    });

    describe('imageBase64', () => {
        it('should create image content part from base64', () => {
            const base64Data = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
            const result = imageBase64(base64Data, 'image/png');
            expect(result).toEqual({
                type: 'image',
                data: base64Data,
                media_type: 'image/png',
            });
        });
    });

    describe('file', () => {
        it('should create file content part with file_id', () => {
            const result = file({ file_id: 'file-123' });
            expect(result).toEqual({
                type: 'file',
                file: {
                    file_id: 'file-123',
                },
            });
        });

        it('should create file content part with url', () => {
            const result = file({ url: 'https://example.com/doc.pdf' });
            expect(result).toEqual({
                type: 'file',
                file: {
                    url: 'https://example.com/doc.pdf',
                },
            });
        });

        it('should create file content part with all options', () => {
            const result = file({
                url: 'https://example.com/doc.pdf',
                filename: 'document.pdf',
                media_type: 'application/pdf',
            });
            expect(result).toEqual({
                type: 'file',
                file: {
                    url: 'https://example.com/doc.pdf',
                    filename: 'document.pdf',
                    media_type: 'application/pdf',
                },
            });
        });
    });

    describe('audio', () => {
        it('should create audio content part', () => {
            const audioData = 'base64-encoded-audio-data';
            const result = audio(audioData, 'mp3');
            expect(result).toEqual({
                type: 'audio',
                audio: {
                    data: audioData,
                    format: 'mp3',
                },
            });
        });

        it('should handle different audio formats', () => {
            const audioData = 'base64-encoded-audio-data';

            expect(audio(audioData, 'wav').audio.format).toBe('wav');
            expect(audio(audioData, 'ogg').audio.format).toBe('ogg');
            expect(audio(audioData, 'flac').audio.format).toBe('flac');
        });
    });
});
