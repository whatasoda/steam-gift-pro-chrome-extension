import { toBlob } from 'html-to-image';
import { sendMessage } from '../lib/messaging';
import { downloadBlob } from './download-blob';

type ScreenshotAssetLoader = (url: string) => Promise<string>;

export const SCREENSHOT_EXCLUDED_SELECTOR = [
  '.gift_status',
  '.gift_controls_buttons',
].join(',');

export const AVATAR_UPGRADE_TIMEOUT_MS = 1_500;

interface GiftScreenshotOptions {
  assetLoader?: ScreenshotAssetLoader;
  avatarTimeoutMs?: number;
  pixelRatio?: number;
  renderer?: typeof toBlob;
}

export const createGiftScreenshot = async (
  target: HTMLElement,
  {
    assetLoader = loadSteamImageDataUrl,
    avatarTimeoutMs = AVATAR_UPGRADE_TIMEOUT_MS,
    pixelRatio = Math.max(1, window.devicePixelRatio),
    renderer = toBlob,
  }: GiftScreenshotOptions = {},
) => {
  await document.fonts?.ready;

  const { removeSnapshot, snapshot } = createScreenshotSnapshot(target);
  const restoreLayout = applyCompactScreenshotLayout(snapshot);
  let restoreAssets: () => void = () => undefined;
  try {
    await upgradeScreenshotAvatars(snapshot, assetLoader, avatarTimeoutMs);
    restoreAssets = await inlineScreenshotAssets(snapshot, assetLoader);
    const blob = await renderer(snapshot, {
      cacheBust: false,
      filter: (node) =>
        !(node instanceof HTMLElement) ||
        (node.dataset.screenshotIgnore !== 'true' &&
          !node.matches(SCREENSHOT_EXCLUDED_SELECTOR)),
      pixelRatio,
      // Steam's stylesheets are cross-origin, so reading cssRules throws.
      // Computed styles are already cloned; only font embedding needs this scan.
      skipFonts: true,
    });
    if (!blob) throw new Error('Could not create the gift screenshot');
    return blob;
  } finally {
    restoreAssets();
    restoreLayout();
    removeSnapshot();
  }
};

export const resolveFullAvatarUrl = (rawUrl: string) => {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (
    url.protocol !== 'https:' ||
    !url.hostname.startsWith('avatars.') ||
    !url.hostname.endsWith('.steamstatic.com')
  ) {
    return null;
  }

  const match = url.pathname.match(
    /^\/([a-f0-9]{40})(?:_(?:medium|full))?\.jpg$/i,
  );
  if (!match) return null;
  url.pathname = `/${match[1]}_full.jpg`;
  return url.toString();
};

const upgradeScreenshotAvatars = async (
  snapshot: HTMLElement,
  assetLoader: ScreenshotAssetLoader,
  timeoutMs: number,
) => {
  const avatars = snapshot.querySelectorAll<HTMLImageElement>(
    '.signature_line .playerAvatar img',
  );
  await Promise.all(
    Array.from(avatars, async (avatar) => {
      const fullUrl = resolveFullAvatarUrl(avatar.currentSrc || avatar.src);
      if (!fullUrl) return;
      const dataUrl = await loadWithinTimeout(
        () => assetLoader(fullUrl),
        timeoutMs,
      );
      if (!dataUrl) return;
      avatar.srcset = '';
      avatar.src = dataUrl;
      await avatar.decode?.().catch(() => undefined);
    }),
  );
};

const loadWithinTimeout = async (
  loader: () => Promise<string>,
  timeoutMs: number,
) => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timeoutId = setTimeout(() => resolve(null), timeoutMs);
  });
  try {
    return await Promise.race([loader().catch(() => null), timeout]);
  } finally {
    clearTimeout(timeoutId);
  }
};

const createScreenshotSnapshot = (target: HTMLElement) => {
  const wrapper = document.createElement('div');
  const snapshot = target.cloneNode(true) as HTMLElement;
  const width = target.getBoundingClientRect().width;
  Object.assign(wrapper.style, {
    left: '-100000px',
    pointerEvents: 'none',
    position: 'fixed',
    top: '0',
    width: `${width}px`,
  });
  wrapper.dataset.screenshotIgnore = 'true';
  wrapper.appendChild(snapshot);
  document.body.appendChild(wrapper);
  return {
    removeSnapshot: () => wrapper.remove(),
    snapshot,
  };
};

const applyCompactScreenshotLayout = (target: HTMLElement) => {
  const restorers: (() => void)[] = [];
  target
    .querySelectorAll<HTMLElement>(SCREENSHOT_EXCLUDED_SELECTOR)
    .forEach((element) => {
      // The renderer copies computed dimensions before its filter runs.
      // Hiding these in the source makes the browser recalculate the parent.
      setTemporaryStyle(element, 'display', 'none', restorers);
    });
  const controls = target.querySelector<HTMLElement>('.gift_controls');
  if (controls) {
    setTemporaryStyle(controls, 'margin-top', '12px', restorers);
    setTemporaryStyle(controls, 'padding-top', '14px', restorers);
    setTemporaryStyle(controls, 'padding-bottom', '14px', restorers);
    const receivedDate = controls.querySelector<HTMLElement>('p:first-child');
    if (receivedDate) {
      setTemporaryStyle(receivedDate, 'margin-bottom', '0px', restorers);
    }
  }
  return () => restoreAll(restorers);
};

const setTemporaryStyle = (
  element: HTMLElement,
  property: string,
  value: string,
  restorers: (() => void)[],
) => {
  const originalValue = element.style.getPropertyValue(property);
  const originalPriority = element.style.getPropertyPriority(property);
  restorers.push(() => {
    if (originalValue) {
      element.style.setProperty(property, originalValue, originalPriority);
    } else {
      element.style.removeProperty(property);
    }
  });
  element.style.setProperty(property, value, 'important');
};

export const loadSteamImageDataUrl: ScreenshotAssetLoader = async (url) => {
  const result = await sendMessage('getSteamImage', { url });
  if (!result.ok)
    throw new Error(`Could not load Steam image (${url}): ${result.error}`);
  return `data:${result.contentType};base64,${result.body}`;
};

const TRANSPARENT_IMAGE_DATA_URL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

const RESOURCE_PROPERTIES = [
  'background-image',
  'mask-image',
  '-webkit-mask-image',
] as const;

const inlineScreenshotAssets = async (
  target: HTMLElement,
  assetLoader: ScreenshotAssetLoader,
) => {
  const restorers: (() => void)[] = [];
  const cache = new Map<string, Promise<string>>();
  const load = (url: string) => {
    const existing = cache.get(url);
    if (existing) return existing;
    const pending = assetLoader(url);
    cache.set(url, pending);
    return pending;
  };

  try {
    const elements = [target, ...target.querySelectorAll<HTMLElement>('*')];
    const images = target.matches('img') ? [target as HTMLImageElement] : [];
    images.push(...target.querySelectorAll<HTMLImageElement>('img'));

    const results = await Promise.allSettled([
      ...images.map(async (image) => {
        const source = image.currentSrc || image.src;
        if (!source || isInlineUrl(source)) return;
        const originalSrc = image.getAttribute('src');
        const originalSrcset = image.getAttribute('srcset');
        restorers.push(() => {
          restoreAttribute(image, 'src', originalSrc);
          restoreAttribute(image, 'srcset', originalSrcset);
        });
        let dataUrl: string;
        try {
          dataUrl = await load(source);
        } catch (error) {
          warnSkippedScreenshotAsset(source, error);
          dataUrl = TRANSPARENT_IMAGE_DATA_URL;
        }
        image.srcset = '';
        image.src = dataUrl;
        await image.decode?.().catch(() => undefined);
      }),
      ...elements.flatMap((element) =>
        RESOURCE_PROPERTIES.map(async (property) => {
          const value = getComputedStyle(element).getPropertyValue(property);
          const urls = extractResourceUrls(value);
          if (urls.length === 0) return;

          let inlined = value;
          for (const url of urls) {
            const absoluteUrl = new URL(url, location.href).toString();
            if (isInlineUrl(absoluteUrl)) continue;
            try {
              inlined = inlined.replaceAll(url, await load(absoluteUrl));
            } catch (error) {
              warnSkippedScreenshotAsset(absoluteUrl, error);
              inlined = 'none';
              break;
            }
          }

          const originalValue = element.style.getPropertyValue(property);
          const originalPriority = element.style.getPropertyPriority(property);
          restorers.push(() => {
            if (originalValue) {
              element.style.setProperty(
                property,
                originalValue,
                originalPriority,
              );
            } else {
              element.style.removeProperty(property);
            }
          });
          element.style.setProperty(property, inlined, 'important');
        }),
      ),
    ]);
    const failure = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    if (failure) throw failure.reason;
  } catch (error) {
    restoreAll(restorers);
    throw error;
  }

  return () => restoreAll(restorers);
};

const extractResourceUrls = (value: string) =>
  Array.from(value.matchAll(/url\((['"]?)(.*?)\1\)/g), ([, , url]) => url);

const isInlineUrl = (url: string) => /^(?:data|blob):/i.test(url);

const warnSkippedScreenshotAsset = (url: string, error: unknown) => {
  console.warn('[Steam Gift Pro] Skipped screenshot asset', url, error);
};

const restoreAttribute = (
  element: Element,
  name: string,
  value: string | null,
) => {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
};

const restoreAll = (restorers: (() => void)[]) => {
  for (const restore of restorers.reverse()) restore();
};

export const downloadGiftScreenshot = (blob: Blob, filename: string) => {
  downloadBlob(blob, filename);
};
