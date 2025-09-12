// src/test/setup.ts
import { vi } from 'vitest';

// Mock for Ink's useApp hook
vi.mock('ink', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as any),
    useApp: () => ({
      exit: vi.fn(),
    }),
    render: vi.fn(() => ({
      unmount: vi.fn(),
      rerender: vi.fn(),
    })),
  };
});