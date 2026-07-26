import { describe, expect, it, vi } from 'vitest';
import { STEAM_HEADER_CDN_URL } from '../constants';
import {
  MAX_STEAM_HEADER_BYTES,
  fetchSteamHeader,
  resolveSteamHeaderUrl,
} from './steam-header';

const localizedHeaderUrl =
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3837350/c25c6ce250036bf411ae3a0d1015652ce115d8b6/header_japanese.jpg?t=1784887839';

describe('fetchSteamHeader', () => {
  it('fetches a validated app header and returns its exact bytes', async () => {
    const bytes = Uint8Array.from([0, 1, 127, 128, 255]);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(bytes, {
        headers: { 'content-type': 'image/jpeg; charset=binary' },
      }),
    );

    const result = await fetchSteamHeader({ appId: '620' }, fetcher);

    expect(fetcher).toHaveBeenCalledWith(
      `${STEAM_HEADER_CDN_URL}620/header.jpg`,
    );
    expect(result).toEqual({
      ok: true,
      body: btoa(String.fromCharCode(...bytes)),
      contentType: 'image/jpeg',
    });
  });

  it('fetches the exact localized store header URL after validation', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('image', {
        headers: { 'content-type': 'image/jpeg' },
      }),
    );

    await fetchSteamHeader(
      { appId: '3837350', imageUrl: localizedHeaderUrl },
      fetcher,
    );

    expect(fetcher).toHaveBeenCalledWith(localizedHeaderUrl);
  });

  it('rejects an invalid app ID without making a request', async () => {
    const fetcher = vi.fn<typeof fetch>();

    await expect(
      fetchSteamHeader({ appId: '../store.steampowered.com' }, fetcher),
    ).resolves.toEqual({ ok: false, error: 'invalid-app-id' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('rejects an unreasonably long numeric app ID', async () => {
    const fetcher = vi.fn<typeof fetch>();

    await expect(
      fetchSteamHeader({ appId: '12345678901' }, fetcher),
    ).resolves.toEqual({ ok: false, error: 'invalid-app-id' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'network failure',
      response: new TypeError('offline'),
      expected: 'request-failed',
    },
    {
      name: 'non-success status',
      response: new Response('missing', { status: 404 }),
      expected: 'http-error',
    },
    {
      name: 'non-image response',
      response: new Response('<html></html>', {
        headers: { 'content-type': 'text/html' },
      }),
      expected: 'invalid-content-type',
    },
    {
      name: 'oversized declared response',
      response: new Response('image', {
        headers: {
          'content-length': String(MAX_STEAM_HEADER_BYTES + 1),
          'content-type': 'image/jpeg',
        },
      }),
      expected: 'image-too-large',
    },
  ])('returns a typed error for $name', async ({ response, expected }) => {
    const fetcher = vi.fn<typeof fetch>();
    if (response instanceof Error) fetcher.mockRejectedValue(response);
    else fetcher.mockResolvedValue(response);

    await expect(fetchSteamHeader({ appId: '620' }, fetcher)).resolves.toEqual({
      ok: false,
      error: expected,
    });
  });

  it('stops reading a response that exceeds the size limit', async () => {
    const chunk = new Uint8Array(MAX_STEAM_HEADER_BYTES / 2 + 1);
    let readCount = 0;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        readCount += 1;
        controller.enqueue(chunk);
      },
      cancel() {
        cancelled = true;
      },
    });
    const response = new Response(body, {
      headers: { 'content-type': 'image/jpeg' },
    });
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response);

    await expect(fetchSteamHeader({ appId: '620' }, fetcher)).resolves.toEqual({
      ok: false,
      error: 'image-too-large',
    });
    expect(cancelled).toBe(true);
    expect(readCount).toBeLessThanOrEqual(3);
  });
});

describe('resolveSteamHeaderUrl', () => {
  it.each([
    localizedHeaderUrl,
    localizedHeaderUrl.replace('shared.akamai', 'shared.fastly'),
    'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3837350/header.jpg',
  ])('allows a constrained Steam store header URL: %s', (imageUrl) => {
    expect(resolveSteamHeaderUrl({ appId: '3837350', imageUrl })).toBe(
      imageUrl,
    );
  });

  it.each([
    localizedHeaderUrl.replace('/3837350/', '/620/'),
    localizedHeaderUrl.replace('shared.akamai.steamstatic.com', 'example.com'),
    localizedHeaderUrl.replace('header_japanese.jpg', 'capsule_616x353.jpg'),
    `${localizedHeaderUrl}&redirect=https://example.com`,
    localizedHeaderUrl.replace('https:', 'http:'),
    localizedHeaderUrl.replace('.com/', '.com:444/'),
  ])('rejects an untrusted image URL: %s', (imageUrl) => {
    expect(resolveSteamHeaderUrl({ appId: '3837350', imageUrl })).toBeNull();
  });
});
