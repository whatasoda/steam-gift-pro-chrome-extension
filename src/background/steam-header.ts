import { STEAM_HEADER_CDN_URL, STEAM_STORE_IMAGE_HOSTS } from '../constants';
import type { SteamHeaderRequest, SteamHeaderResult } from '../lib/messaging';

export const MAX_STEAM_HEADER_BYTES = 5 * 1024 * 1024;
export const MAX_STEAM_STORE_HTML_BYTES = 3 * 1024 * 1024;

export const fetchSteamHeader = async (
  request: SteamHeaderRequest,
  fetcher: typeof fetch = fetch,
): Promise<SteamHeaderResult> => {
  const { appId } = request;
  if (!/^\d{1,10}$/.test(appId)) {
    return { ok: false, error: 'invalid-app-id' };
  }

  let imageUrl: string | null;
  if (request.imageUrl) {
    imageUrl = resolveSteamHeaderUrl(request);
  } else {
    imageUrl = request.storeUrl
      ? await findSteamStoreHeaderUrl(request, fetcher)
      : null;
    imageUrl ??= resolveSteamHeaderUrl(request);
  }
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

export const findSteamStoreHeaderUrl = async (
  { appId, storeUrl: rawStoreUrl }: SteamHeaderRequest,
  fetcher: typeof fetch = fetch,
) => {
  const storeUrl = resolveSteamStoreUrl(appId, rawStoreUrl);
  if (!storeUrl) return null;

  let response: Response;
  try {
    response = await fetcher(storeUrl, {
      credentials: 'include',
      redirect: 'error',
    });
  } catch {
    return null;
  }
  if (!response.ok) return null;

  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase();
  if (contentType !== 'text/html') return null;

  const declaredLength = Number(response.headers.get('content-length') ?? 0);
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_STEAM_STORE_HTML_BYTES
  ) {
    return null;
  }

  let html: string;
  try {
    html = await response.text();
  } catch {
    return null;
  }
  if (new TextEncoder().encode(html).byteLength > MAX_STEAM_STORE_HTML_BYTES) {
    return null;
  }

  const imageUrl = extractStoreHeaderImageUrl(html);
  return imageUrl ? resolveSteamHeaderUrl({ appId, imageUrl }) : null;
};

export const resolveSteamStoreUrl = (appId: string, rawStoreUrl?: string) => {
  if (!rawStoreUrl || !/^\d{1,10}$/.test(appId)) return null;

  let url: URL;
  try {
    url = new URL(rawStoreUrl);
  } catch {
    return null;
  }
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'store.steampowered.com' ||
    url.port ||
    url.username ||
    url.password ||
    url.hash ||
    !new RegExp(`^/app/${appId}(?:/|$)`).test(url.pathname)
  ) {
    return null;
  }
  return url.toString();
};

export const extractStoreHeaderImageUrl = (html: string) => {
  const imageTag = html
    .match(/<img\b[^>]*>/gi)
    ?.find((tag) =>
      /\bclass\s*=\s*(["'])[^"']*\bgame_header_image_full\b[^"']*\1/i.test(tag),
    );
  const rawUrl = imageTag?.match(/\bsrc\s*=\s*(["'])(.*?)\1/i)?.[2];
  return rawUrl ? decodeHtmlAttribute(rawUrl) : null;
};

const decodeHtmlAttribute = (value: string) =>
  value
    .replace(/&amp;|&#38;|&#x26;/gi, '&')
    .replace(/&quot;|&#34;|&#x22;/gi, '"')
    .replace(/&apos;|&#39;|&#x27;/gi, "'");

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
