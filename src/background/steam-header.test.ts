import { describe, expect, it, vi } from 'vitest';
import { STEAM_HEADER_CDN_URL } from '../constants';
import { MAX_STEAM_HEADER_BYTES, fetchSteamHeader } from './steam-header';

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
