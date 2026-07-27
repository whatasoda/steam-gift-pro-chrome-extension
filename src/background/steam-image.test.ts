import { describe, expect, it, vi } from 'vitest';
import {
  MAX_STEAM_IMAGE_BYTES,
  fetchSteamImage,
  resolveSteamImageUrl,
} from './steam-image';

const economyImageUrl =
  'https://community.akamai.steamstatic.com/economy/image/abc_123-XYZ/330x192?allow_animated=1';

describe('fetchSteamImage', () => {
  it('fetches an allowed Steam CDN image without page CORS restrictions', async () => {
    const bytes = Uint8Array.from([0, 1, 127, 128, 255]);
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(bytes, { headers: { 'content-type': 'image/webp' } }),
      );

    await expect(
      fetchSteamImage({ url: economyImageUrl }, fetcher),
    ).resolves.toEqual({
      ok: true,
      body: btoa(String.fromCharCode(...bytes)),
      contentType: 'image/webp',
    });
    expect(fetcher).toHaveBeenCalledWith(economyImageUrl, {
      redirect: 'error',
    });
  });

  it.each([
    'https://example.com/image.jpg',
    'http://community.akamai.steamstatic.com/economy/image/abc',
    'https://community.akamai.steamstatic.com:444/economy/image/abc',
    'not a URL',
  ])('rejects an untrusted asset URL: %s', async (url) => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(fetchSteamImage({ url }, fetcher)).resolves.toEqual({
      ok: false,
      error: 'invalid-image-url',
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('rejects non-image and oversized responses', async () => {
    const nonImageFetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response('<html>', { headers: { 'content-type': 'text/html' } }),
      );
    await expect(
      fetchSteamImage({ url: economyImageUrl }, nonImageFetcher),
    ).resolves.toEqual({ ok: false, error: 'invalid-content-type' });

    const oversizedFetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('image', {
        headers: {
          'content-length': String(MAX_STEAM_IMAGE_BYTES + 1),
          'content-type': 'image/jpeg',
        },
      }),
    );
    await expect(
      fetchSteamImage({ url: economyImageUrl }, oversizedFetcher),
    ).resolves.toEqual({ ok: false, error: 'image-too-large' });
  });
});

describe('resolveSteamImageUrl', () => {
  it.each([
    economyImageUrl,
    'https://avatars.akamai.steamstatic.com/avatar.jpg',
    'https://avatars.fastly.steamstatic.com/avatar.jpg',
    'https://community.fastly.steamstatic.com/economy/image/asset',
    'https://community.cloudflare.steamstatic.com/economy/image/asset',
    'https://shared.akamai.steamstatic.com/community_assets/image.jpg',
    'https://shared.fastly.steamstatic.com/community_assets/image.jpg',
    'https://cdn.akamai.steamstatic.com/steam/apps/620/header.jpg',
    'https://steamcommunity.com/public/images/gift.png',
  ])('allows a known Steam image host: %s', (url) => {
    expect(resolveSteamImageUrl(url)).toBe(url);
  });

  it.each([
    'https://steamstatic.com.example.com/image.jpg',
    'https://evilsteamstatic.com/image.jpg',
  ])('rejects a deceptive Steam image host: %s', (url) => {
    expect(resolveSteamImageUrl(url)).toBeNull();
  });
});
