import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

vi.mock('wxt/utils/storage', () => ({
  storage: {
    defineItem: <T>(_: string, options: { fallback: T }) => ({
      getValue: vi.fn<() => Promise<T>>(async () => options.fallback),
      setValue: vi.fn<(value: T) => Promise<void>>(async () => undefined),
    }),
  },
}));

Object.assign(globalThis, {
  chrome: {
    runtime: { id: 'vitest-extension' },
  },
});
