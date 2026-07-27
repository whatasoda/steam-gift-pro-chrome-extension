import type {
  SteamImageContentType,
  SteamImageRequest,
  SteamImageResult,
} from '../lib/messaging';

export const MAX_STEAM_IMAGE_BYTES = 10 * 1024 * 1024;

const ALLOWED_CONTENT_TYPES = new Set<SteamImageContentType>([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const fetchSteamImage = async (
  { url: rawUrl }: SteamImageRequest,
  fetcher: typeof fetch = fetch,
): Promise<SteamImageResult> => {
  const url = resolveSteamImageUrl(rawUrl);
  if (!url) return { ok: false, error: 'invalid-image-url' };

  let response: Response;
  try {
    response = await fetcher(url, { redirect: 'error' });
  } catch {
    return { ok: false, error: 'request-failed' };
  }
  if (!response.ok) return { ok: false, error: 'http-error' };

  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase() as SteamImageContentType | undefined;
  if (!contentType || !ALLOWED_CONTENT_TYPES.has(contentType)) {
    return { ok: false, error: 'invalid-content-type' };
  }

  const declaredLength = Number(response.headers.get('content-length') ?? 0);
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_STEAM_IMAGE_BYTES
  ) {
    return { ok: false, error: 'image-too-large' };
  }

  let buffer: ArrayBuffer | null;
  try {
    buffer = await readLimitedBody(response, MAX_STEAM_IMAGE_BYTES);
  } catch {
    return { ok: false, error: 'request-failed' };
  }
  if (!buffer) return { ok: false, error: 'image-too-large' };

  return {
    ok: true,
    body: bufferToBase64(buffer),
    contentType,
  };
};

export const resolveSteamImageUrl = (rawUrl: string) => {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  if (
    url.protocol !== 'https:' ||
    !isTrustedSteamImageHost(url.hostname) ||
    url.port ||
    url.username ||
    url.password ||
    url.hash
  ) {
    return null;
  }
  return url.toString();
};

export const isTrustedSteamImageHost = (hostname: string) =>
  hostname === 'steamcommunity.com' ||
  hostname === 'steamstatic.com' ||
  hostname.endsWith('.steamstatic.com');

const readLimitedBody = async (
  response: Response,
  maximumBytes: number,
): Promise<ArrayBuffer | null> => {
  if (!response.body) return new ArrayBuffer(0);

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
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.buffer;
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
