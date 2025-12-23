import { test, expect } from '@playwright/test';

test('system health check', async ({ request }) => {
    const response = await request.get('/health');
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.status).toBe('ok');
});

test('api info check', async ({ request }) => {
    const response = await request.get('/v1');
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.name).toBe('One API');
});
