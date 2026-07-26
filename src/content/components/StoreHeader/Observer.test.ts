import { describe, expect, it } from 'vitest';
import { parseStoreHeader } from './Observer';

const imageUrl =
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3837350/c25c6ce250036bf411ae3a0d1015652ce115d8b6/header_japanese.jpg?t=1784887839';

describe('parseStoreHeader', () => {
  it('extracts the app, localized title, and visible header image', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <div id="appHubAppName"> Staffer Retro: 超能力推理クエスト </div>
      <div id="gameHeaderImageCtn">
        <img class="game_header_image_full" src="${imageUrl}" />
      </div>
    `;
    const container = root.querySelector<HTMLElement>('#gameHeaderImageCtn')!;

    expect(parseStoreHeader(root, '/app/3837350/Staffer_Retro/')).toEqual({
      appId: '3837350',
      container,
      imageUrl,
      title: 'Staffer Retro: 超能力推理クエスト',
    });
  });

  it.each([
    ['missing app ID', '/search/', true, true],
    ['missing image', '/app/3837350/', false, true],
    ['missing title', '/app/3837350/', true, false],
  ])('returns null for %s', (_, pathname, hasImage, hasTitle) => {
    const root = document.createElement('div');
    root.innerHTML = `
      ${hasTitle ? '<div id="appHubAppName">Game</div>' : ''}
      <div id="gameHeaderImageCtn">
        ${hasImage ? `<img class="game_header_image_full" src="${imageUrl}" />` : ''}
      </div>
    `;

    expect(parseStoreHeader(root, pathname)).toBeNull();
  });
});
