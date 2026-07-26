import { STEAM_HEADER_CDN_URL } from '../constants';
import type { SteamHeaderRequest, SteamHeaderResult } from '../lib/messaging';

export const MAX_STEAM_HEADER_BYTES = 5 * 1024 * 1024;

export const fetchSteamHeader = async (
  { appId }: SteamHeaderRequest,
  fetcher: typeof fetch = fetch,
): Promise<SteamHeaderResult> => {
  if (!/^\d{1,10}$/.test(appId)) {
    return { ok: false, error: 'invalid-app-id' };
  }

  let response: Response;
  try {
    response = await fetcher(`${STEAM_HEADER_CDN_URL}${appId}/header.jpg`);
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
