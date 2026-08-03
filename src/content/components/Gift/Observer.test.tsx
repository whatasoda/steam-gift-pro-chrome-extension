import { describe, expect, it } from 'vitest';
import { parseGiftItem, parseGiftStoreItem } from './Observer';

const createGiftMarkup = (...scripts: string[]) => {
  const container = document.createElement('div');
  container.innerHTML = `
    <div><div><div>
      <div id="pending_gift_iteminfo_123_content"></div>
    </div></div></div>
  `;

  scripts.forEach((source) => {
    const script = document.createElement('script');
    script.textContent = source;
    container.appendChild(script);
  });

  const contentBox = container.querySelector<HTMLElement>(
    '#pending_gift_iteminfo_123_content',
  );
  if (!contentBox) throw new Error('Test fixture is missing its content box');

  return { container, contentBox };
};

describe('parseGiftItem', () => {
  it('extracts the gift id, title, and Steam store link from BuildHover data', () => {
    const data = {
      id: '123',
      name: 'Portal 2',
      actions: [
        {
          name: 'View',
          link: 'https://store.steampowered.com/app/620/Portal_2/',
        },
      ],
    };
    const { container, contentBox } = createGiftMarkup(
      `BuildHover('pending_gift_iteminfo_123', ${JSON.stringify(data)}, UserYou);`,
    );

    expect(parseGiftItem(contentBox)).toEqual({
      id: '123',
      title: 'Portal 2',
      storeItem: {
        id: '620',
        type: 'app',
        url: 'https://store.steampowered.com/app/620/Portal_2/',
      },
      container,
      contentBox,
    });
  });

  it('extracts a Steam bundle action from a multi-item gift', () => {
    const data = {
      id: '123',
      name: 'Multiplayer',
      actions: [
        {
          name: 'View in store',
          link: 'https://store.steampowered.com/bundle/46115/_/',
        },
      ],
    };
    const { contentBox } = createGiftMarkup(
      `BuildHover('pending_gift_iteminfo_123', ${JSON.stringify(data)}, UserYou);`,
    );

    expect(parseGiftItem(contentBox)?.storeItem).toEqual({
      id: '46115',
      type: 'bundle',
      url: 'https://store.steampowered.com/bundle/46115/_/',
    });
  });

  it('preserves a real Steam 18-digit gift ID without numeric rounding', () => {
    const id = '303580216504423909';
    const data = {
      id,
      name: '33 Immortals',
      actions: [
        {
          name: 'ストアで表示',
          link: 'https://store.steampowered.com/app/958520/33_Immortals/',
        },
      ],
    };
    const { contentBox } = createGiftMarkup(
      `BuildHover('pending_gift_iteminfo_123', ${JSON.stringify(data)}, UserYou);`,
    );
    contentBox.id = `pending_gift_iteminfo_${id}_content`;

    expect(parseGiftItem(contentBox)?.id).toBe(id);
  });

  it('ignores unrelated script tags before the BuildHover data', () => {
    const data = {
      id: '123',
      name: 'Half-Life',
      actions: [
        {
          name: 'View',
          link: 'https://store.steampowered.com/app/70/HalfLife/',
        },
      ],
    };
    const { contentBox } = createGiftMarkup(
      'window.unrelated = true;',
      `BuildHover('pending_gift_iteminfo_123', ${JSON.stringify(data)}, UserYou);`,
    );

    expect(parseGiftItem(contentBox)?.title).toBe('Half-Life');
  });

  it.each([
    ['missing BuildHover data', 'window.unrelated = true;'],
    [
      'malformed JSON',
      "BuildHover('pending_gift_iteminfo_123', {invalid}, UserYou);",
    ],
    [
      'a non-store action',
      `BuildHover('pending_gift_iteminfo_123', ${JSON.stringify({
        id: '123',
        name: 'Portal 2',
        actions: [
          { name: 'Community', link: 'https://steamcommunity.com/app/620/' },
        ],
      })}, UserYou);`,
    ],
  ])('returns null for %s', (_, script) => {
    const { contentBox } = createGiftMarkup(script);

    expect(parseGiftItem(contentBox)).toBeNull();
  });
});

describe('parseGiftStoreItem', () => {
  it.each([
    [
      'https://store.steampowered.com/app/620/Portal_2/',
      { id: '620', type: 'app' },
    ],
    [
      'https://store.steampowered.com/bundle/46115/_/',
      { id: '46115', type: 'bundle' },
    ],
    ['https://store.steampowered.com/sub/469/', { id: '469', type: 'sub' }],
  ])('parses %s', (url, expected) => {
    expect(parseGiftStoreItem(url)).toMatchObject(expected);
  });

  it.each([
    'https://store.steampowered.com.example.com/bundle/46115/',
    'http://store.steampowered.com/bundle/46115/',
    'https://store.steampowered.com/bundle/not-a-number/',
    'https://store.steampowered.com/bundle/46115/#fragment',
  ])('rejects an untrusted store URL: %s', (url) => {
    expect(parseGiftStoreItem(url)).toBeNull();
  });
});
