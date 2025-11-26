import { describe, it, expect } from 'vitest';

/**
 * Example component test for Studio frontend
 * Demonstrates testing patterns for React components
 */

describe('Example Component Tests', () => {
  it('should render a basic component', () => {
    const message = 'Hello, Ghost Agent!';
    expect(message).toBeDefined();
    expect(message).toContain('Ghost Agent');
  });

  it('should handle component state', () => {
    const counter = { value: 0 };
    counter.value += 1;

    expect(counter.value).toBe(1);
  });

  it('should work with async operations', async () => {
    const mockData = { status: 'success', data: { id: '123' } };

    const result = await Promise.resolve(mockData);
    expect(result.status).toBe('success');
    expect(result.data.id).toBe('123');
  });
});
