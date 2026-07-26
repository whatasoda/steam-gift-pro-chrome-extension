import { STEAM_HEADER_CDN_URL, STEAM_STORE_IMAGE_HOSTS } from '../constants';
import type { SteamHeaderRequest, SteamHeaderResult } from '../lib/messaging';

export const MAX_STEAM_HEADER_BYTES = 5 * 1024 * 1024;

export const fetchSteamHeader = async (
  request: SteamHeaderRequest,
  fetcher: typeof fetch = fetch,
): Promise<SteamHeaderResult> => {
  const { appId } = request;
  if (!/^\d{1,10}$/.test(appId)) {
    return { ok: false, error: 'invalid-app-id' };
  }

  const imageUrl = resolveSteamHeaderUrl(request);
  if (!imageUrl) {
    return { ok: false, error: 'invalid-image-url' };
  }

  let response: Response;
  try {
    response = await fetcher(imageUrl);
  } catch {
    return { ok: false, error: 'request-failed' };
  }

  if (!response.ok) {
    return { ok: false, error: 'http-error' };
  }

  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase();
  if (contentType !== 'image/jpeg') {
    return { ok: false, error: 'invalid-content-type' };
  }

  const contentLength = response.headers.get('content-length');
  const declaredLength = contentLength === null ? 0 : Number(contentLength);
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_STEAM_HEADER_BYTES
  ) {
    return { ok: false, error: 'image-too-large' };
  }

  const body = await readLimitedBody(response, MAX_STEAM_HEADER_BYTES);
  if (!body.ok) return body;

  return {
    ok: true,
    body: bufferToBase64(body.buffer),
    contentType,
  };
};

export const resolveSteamHeaderUrl = ({
  appId,
  imageUrl,
}: SteamHeaderRequest) => {
  if (!/^\d{1,10}$/.test(appId)) return null;
  if (!imageUrl) return `${STEAM_HEADER_CDN_URL}${appId}/header.jpg`;

  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }

  if (
    url.protocol !== 'https:' ||
    !STEAM_STORE_IMAGE_HOSTS.includes(
      url.hostname as (typeof STEAM_STORE_IMAGE_HOSTS)[number],
    ) ||
    url.port ||
    url.username ||
    url.password ||
    url.hash
  ) {
    return null;
  }

  const pathPattern = new RegExp(
    `^/store_item_assets/steam/apps/${appId}/(?:[a-f0-9]{40}/)?header(?:_[a-z0-9_-]+)?\\.jpg$`,
    'i',
  );
  if (!pathPattern.test(url.pathname)) return null;

  const hasInvalidQuery = Array.from(url.searchParams).some(
    ([key, value]) => key !== 't' || !/^\d+$/.test(value),
  );
  return hasInvalidQuery ? null : url.toString();
};

const readLimitedBody = async (
  response: Response,
  maximumBytes: number,
): Promise<
  { ok: true; buffer: ArrayBuffer } | Extract<SteamHeaderResult, { ok: false }>
> => {
  if (!response.body) {
    return { ok: true, buffer: new ArrayBuffer(0) };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let byteLength = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      byteLength += value.byteLength;
      if (byteLength > maximumBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, error: 'image-too-large' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, error: 'request-failed' };
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, buffer: bytes.buffer };
};

const bufferToBase64 = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  const chunks: string[] = [];
  const chunkSize = 8_192;

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    chunks.push(
      String.fromCharCode(...bytes.subarray(offset, offset + chunkSize)),
    );
  }

  return btoa(chunks.join(''));
};
