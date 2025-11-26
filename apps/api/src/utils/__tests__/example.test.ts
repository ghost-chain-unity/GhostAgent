import { describe, it, expect } from 'vitest';

/**
 * Example unit test for API utilities
 * Demonstrates testing patterns for the Ghost Agent API
 */

describe('Example Unit Tests', () => {
  it('should demonstrate basic test structure', () => {
    const result = 2 + 2;
    expect(result).toBe(4);
  });

  it('should handle string operations', () => {
    const greeting = 'Hello, Ghost Agent!';
    expect(greeting).toContain('Ghost Agent');
    expect(greeting.length).toBeGreaterThan(0);
  });

  it('should work with objects', () => {
    const project = {
      id: '123',
      name: 'test-project',
      template: 'react-starter',
    };

    expect(project).toHaveProperty('id');
    expect(project.template).toBe('react-starter');
  });
});
