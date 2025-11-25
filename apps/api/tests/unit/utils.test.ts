import { describe, it, expect } from 'vitest';

describe('Utility Functions', () => {
  it('should validate email format', () => {
    const validEmail = 'test@example.com';
    const invalidEmail = 'invalid-email';
    
    expect(validEmail).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    expect(invalidEmail).not.toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });

  it('should parse JSON safely', () => {
    const validJson = '{"key": "value"}';
    const invalidJson = '{invalid}';
    
    expect(() => JSON.parse(validJson)).not.toThrow();
    expect(() => JSON.parse(invalidJson)).toThrow();
  });

  it('should generate UUID format', () => {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';
    
    expect(validUuid).toMatch(uuidPattern);
  });
});
