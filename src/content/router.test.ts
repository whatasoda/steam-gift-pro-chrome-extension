import { describe, expect, it } from 'vitest';
import { isGiftInventoryPath, isStoreAppPath } from './router';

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

describe('isStoreAppPath', () => {
  it.each(['/app/620', '/app/620/', '/app/3837350/Staffer_Retro/'])(
    'matches a Steam app path: %s',
    (pathname) => expect(isStoreAppPath(pathname)).toBe(true),
  );

  it.each(['/search', '/bundle/123', '/app/not-a-number'])(
    'rejects an unrelated store path: %s',
    (pathname) => expect(isStoreAppPath(pathname)).toBe(false),
  );
});
