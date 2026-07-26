import { describe, expect, it, vi } from 'vitest';
import { createCustomFetch } from './custom-fetch';

describe('createCustomFetch', () => {
  it('proxies Steam CDN GET requests through the extension background worker', async () => {
    const nativeFetch = vi.fn<typeof window.fetch>();
    const sendMessage = vi.fn<() => Promise<unknown>>().mockResolvedValue({
      body: btoa('thumbnail'),
      headers: { 'content-type': 'image/jpeg' },
      status: 200,
      statusText: 'OK',
    }) as unknown as Parameters<typeof createCustomFetch>[1];
    const customFetch = createCustomFetch(nativeFetch, sendMessage);

    const response = await customFetch(
      'https://cdn.akamai.steamstatic.com/steam/apps/620/header.jpg',
    );

    expect(sendMessage).toHaveBeenCalledWith(
      'fetch-bypass',
      'https://cdn.akamai.steamstatic.com/',
      'steam/apps/620/header.jpg',
    );
    expect(nativeFetch).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(await response.text()).toBe('thumbnail');
  });

  it('uses native fetch for requests outside the allowlisted Steam CDN', async () => {
    const nativeResponse = new Response('native');
    const nativeFetch = vi
      .fn<typeof window.fetch>()
      .mockResolvedValue(nativeResponse);
    const sendMessage = vi.fn<() => void>() as unknown as Parameters<
      typeof createCustomFetch
    >[1];
    const customFetch = createCustomFetch(nativeFetch, sendMessage);

    const response = await customFetch(
      'https://store.steampowered.com/app/620/',
    );

    expect(sendMessage).not.toHaveBeenCalled();
    expect(nativeFetch).toHaveBeenCalledOnce();
    expect(nativeFetch).toHaveBeenCalledWith(expect.any(Request));
    expect(response).toBe(nativeResponse);
  });
});
