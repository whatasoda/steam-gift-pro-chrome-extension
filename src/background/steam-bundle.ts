import type {
  SteamBundleItem,
  SteamBundleRequest,
  SteamBundleResult,
} from '../lib/messaging';

export const MAX_STEAM_BUNDLE_HTML_BYTES = 3 * 1024 * 1024;
export const MAX_STEAM_BUNDLE_ITEMS = 100;

export const fetchSteamBundle = async (
  request: SteamBundleRequest,
  fetcher: typeof fetch = fetch,
): Promise<SteamBundleResult> => {
  if (!/^\d{1,10}$/.test(request.bundleId)) {
    return { ok: false, error: 'invalid-bundle-id' };
  }

  const storeUrl = resolveSteamBundleUrl(request.bundleId, request.storeUrl);
  if (!storeUrl) return { ok: false, error: 'invalid-store-url' };

  let response: Response;
  try {
    response = await fetcher(storeUrl, {
      credentials: 'include',
      redirect: 'error',
    });
  } catch {
    return { ok: false, error: 'request-failed' };
  }
  if (!response.ok) return { ok: false, error: 'http-error' };

  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase();
  if (contentType !== 'text/html') {
    return { ok: false, error: 'invalid-content-type' };
  }

  const declaredLength = Number(response.headers.get('content-length') ?? 0);
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_STEAM_BUNDLE_HTML_BYTES
  ) {
    return { ok: false, error: 'response-too-large' };
  }

  let html: string;
  try {
    html = await response.text();
  } catch {
    return { ok: false, error: 'request-failed' };
  }
  if (new TextEncoder().encode(html).byteLength > MAX_STEAM_BUNDLE_HTML_BYTES) {
    return { ok: false, error: 'response-too-large' };
  }

  const items = extractSteamBundleItems(html);
  return items ? { ok: true, items } : { ok: false, error: 'invalid-response' };
};

export const resolveSteamBundleUrl = (
  bundleId: string,
  rawStoreUrl: string,
) => {
  if (!/^\d{1,10}$/.test(bundleId)) return null;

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
    !new RegExp(`^/bundle/${bundleId}(?:/|$)`).test(url.pathname)
  ) {
    return null;
  }
  return url.toString();
};

export const extractSteamBundleItems = (
  html: string,
): SteamBundleItem[] | null => {
  const encodedData = html.match(
    /\bdata-ds-bundle-data\s*=\s*(["'])(.*?)\1/is,
  )?.[2];
  if (!encodedData) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeHtml(encodedData));
  } catch {
    return null;
  }

  const records = asRecord(parsed)?.m_rgItems;
  if (!Array.isArray(records)) return null;

  const appIds = records.flatMap((record) => {
    const included = asRecord(record)?.m_rgIncludedAppIDs;
    return Array.isArray(included) ? included.filter(isAppId).map(String) : [];
  });
  const uniqueAppIds = [...new Set(appIds)];
  if (
    uniqueAppIds.length === 0 ||
    uniqueAppIds.length > MAX_STEAM_BUNDLE_ITEMS
  ) {
    return null;
  }

  const titles = extractBundleAppTitles(html);
  return uniqueAppIds.map((appId) => ({
    appId,
    storeUrl: `https://store.steampowered.com/app/${appId}/`,
    title: titles.get(appId) ?? `Steam App ${appId}`,
  }));
};

const extractBundleAppTitles = (html: string) => {
  const matches = Array.from(
    html.matchAll(/<div\b[^>]*\bdata-ds-appid\s*=\s*(["'])([^"']+)\1[^>]*>/gi),
  );
  const titles = new Map<string, string>();

  matches.forEach((match, index) => {
    const start = match.index + match[0].length;
    const end =
      matches[index + 1]?.index ?? Math.min(html.length, start + 20_000);
    const rawTitle = html
      .slice(start, end)
      .match(
        /<div\b[^>]*\bclass\s*=\s*(["'])[^"']*\btab_item_name\b[^"']*\1[^>]*>([\s\S]*?)<\/div>/i,
      )?.[2];
    if (!rawTitle) return;

    const ids = match[2]
      .split(',')
      .map((id) => id.trim())
      .filter((id) => /^\d{1,10}$/.test(id));
    const title = decodeHtml(rawTitle.replace(/<[^>]+>/g, '')).trim();
    ids.forEach((id) => {
      titles.set(id, ids.length === 1 ? title : `${title} (${id})`);
    });
  });

  return titles;
};

const asRecord = (value: unknown) =>
  typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;

const isAppId = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= 9_999_999_999;

const decodeHtml = (value: string) =>
  value
    .replace(/&quot;|&#34;|&#x22;/gi, '"')
    .replace(/&apos;|&#39;|&#x27;/gi, "'")
    .replace(/&lt;|&#60;|&#x3c;/gi, '<')
    .replace(/&gt;|&#62;|&#x3e;/gi, '>')
    .replace(/&amp;|&#38;|&#x26;/gi, '&');
