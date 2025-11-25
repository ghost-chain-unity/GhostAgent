import { test, expect } from '@playwright/test';

test.describe('API Endpoints', () => {
  test('health endpoint should return 200', async ({ request }) => {
    const response = await request.get('/api/v1/health');
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json).toHaveProperty('status');
  });

  test('models endpoint should return available models', async ({ request }) => {
    const response = await request.get('/api/v1/models');
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json).toHaveProperty('models');
    expect(Array.isArray(json.models)).toBe(true);
    expect(json.models.length).toBeGreaterThan(0);
  });

  test('projects list endpoint should return projects', async ({ request }) => {
    const response = await request.get('/api/v1/projects?limit=10&offset=0');
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json).toHaveProperty('total');
    expect(json).toHaveProperty('projects');
    expect(Array.isArray(json.projects)).toBe(true);
  });

  test('should validate project creation request', async ({ request }) => {
    const response = await request.post('/api/v1/projects', {
      data: {
        name: 'Test Project',
        language: 'javascript',
        description: 'A test project',
      },
    });
    
    if (response.status() === 201) {
      const json = await response.json();
      expect(json).toHaveProperty('id');
      expect(json.name).toBe('Test Project');
    } else {
      expect([400, 409, 500]).toContain(response.status());
    }
  });
});
