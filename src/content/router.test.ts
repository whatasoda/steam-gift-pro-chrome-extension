import { describe, expect, it } from 'vitest';
import { isGiftInventoryPath } from './router';

describe('isGiftInventoryPath', () => {
  it.each([
    '/profiles/76561198000000000/inventory',
    '/profiles/76561198000000000/inventory/',
    '/id/example/inventory',
  ])('matches a Steam inventory path: %s', (pathname) => {
    expect(isGiftInventoryPath(pathname)).toBe(true);
  });

  it.each(['/profiles/76561198000000000', '/id/example/games', '/app/620'])(
    'rejects an unrelated path: %s',
    (pathname) => {
      expect(isGiftInventoryPath(pathname)).toBe(false);
    },
  );
});
