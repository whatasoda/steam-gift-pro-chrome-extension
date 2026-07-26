import '@testing-library/jest-dom/vitest';

Object.assign(globalThis, {
  chrome: {
    runtime: { id: 'vitest-extension' },
  },
});
