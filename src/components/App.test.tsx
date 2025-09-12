import { expect, test } from 'vitest';

// Simple test to verify the testing setup works
test('should pass a simple test', () => {
  expect(1 + 1).toBe(2);
});

// Test that our App component file can be imported
test('should import App component', async () => {
  const appModule = await import('./App.js');
  expect(appModule.default).toBeDefined();
});