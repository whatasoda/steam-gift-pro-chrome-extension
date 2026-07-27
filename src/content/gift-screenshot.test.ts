import { afterEach, describe, expect, it, vi } from 'vitest';
import { toBlob } from 'html-to-image';
import {
  createGiftScreenshot,
  downloadGiftScreenshot,
  resolveFullAvatarUrl,
} from './gift-screenshot';
import { OBJECT_URL_REVOKE_DELAY_MS } from './download-blob';

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL',
);
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'revokeObjectURL',
);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  restoreUrlMethod('createObjectURL', originalCreateObjectURL);
  restoreUrlMethod('revokeObjectURL', originalRevokeObjectURL);
});

const restoreUrlMethod = (
  name: 'createObjectURL' | 'revokeObjectURL',
  descriptor?: PropertyDescriptor,
) => {
  if (descriptor) Object.defineProperty(URL, name, descriptor);
  else Reflect.deleteProperty(URL, name);
};

describe('gift screenshot', () => {
  it.each([
    'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7.jpg',
    'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7_medium.jpg',
    'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7_full.jpg',
  ])('resolves the full-size Steam avatar URL from %s', (url) => {
    expect(resolveFullAvatarUrl(url)).toBe(
      'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7_full.jpg',
    );
  });

  it('resolves full-size avatars served by another Steam CDN', () => {
    expect(
      resolveFullAvatarUrl(
        'https://avatars.fastly.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7.jpg',
      ),
    ).toBe(
      'https://avatars.fastly.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7_full.jpg',
    );
  });

  it.each([
    'https://example.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7.jpg',
    'https://avatars.akamai.steamstatic.com/not-an-avatar.jpg',
    'not a URL',
  ])('does not rewrite an unsupported avatar URL: %s', (url) => {
    expect(resolveFullAvatarUrl(url)).toBeNull();
  });

  it('renders at the supplied Retina pixel ratio and omits controls', async () => {
    const blob = new Blob(['png'], { type: 'image/png' });
    const renderer = vi.fn<typeof toBlob>().mockResolvedValue(blob);
    const target = document.createElement('section');
    const content = document.createElement('div');
    const controls = document.createElement('div');
    controls.dataset.screenshotIgnore = 'true';
    const giftStatus = document.createElement('p');
    giftStatus.className = 'gift_status';
    const giftActions = document.createElement('div');
    giftActions.className = 'gift_controls_buttons';

    await expect(
      createGiftScreenshot(target, { pixelRatio: 2, renderer }),
    ).resolves.toBe(blob);

    const options = renderer.mock.calls[0]?.[1];
    expect(options).toMatchObject({
      cacheBust: false,
      pixelRatio: 2,
      skipFonts: true,
    });
    expect(options?.filter?.(content)).toBe(true);
    expect(options?.filter?.(controls)).toBe(false);
    expect(options?.filter?.(giftStatus)).toBe(false);
    expect(options?.filter?.(giftActions)).toBe(false);
  });

  it('inlines Steam images during rendering and restores the live page', async () => {
    const imageUrl =
      'https://community.akamai.steamstatic.com/economy/image/asset/330x192?allow_animated=1';
    const dataUrl = 'data:image/jpeg;base64,aW1hZ2U=';
    const target = document.createElement('section');
    const image = document.createElement('img');
    image.src = imageUrl;
    image.srcset = `${imageUrl} 2x`;
    target.style.backgroundImage = `url("${imageUrl}")`;
    target.appendChild(image);
    document.body.appendChild(target);
    const assetLoader = vi
      .fn<(url: string) => Promise<string>>()
      .mockResolvedValue(dataUrl);
    const blob = new Blob(['png'], { type: 'image/png' });
    const renderer = vi
      .fn<typeof toBlob>()
      .mockImplementation(async (snapshot) => {
        const snapshotImage = snapshot.querySelector('img')!;
        expect(snapshot).not.toBe(target);
        expect(snapshotImage.src).toBe(dataUrl);
        expect(snapshotImage.srcset).toBe('');
        expect(snapshot.style.backgroundImage).toContain(dataUrl);
        expect(image.src).toBe(imageUrl);
        return blob;
      });

    await createGiftScreenshot(target, { assetLoader, renderer });

    expect(assetLoader).toHaveBeenCalledOnce();
    expect(image.src).toBe(imageUrl);
    expect(image.srcset).toBe(`${imageUrl} 2x`);
    expect(target.style.backgroundImage).toBe(`url("${imageUrl}")`);
    target.remove();
  });

  it('upgrades the sender avatar in the screenshot snapshot', async () => {
    const avatarUrl =
      'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7.jpg';
    const fullAvatarUrl =
      'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7_full.jpg';
    const fullAvatarDataUrl = 'data:image/jpeg;base64,ZnVsbA==';
    const target = document.createElement('section');
    target.innerHTML = `<div class="signature_line"><div class="playerAvatar"><img src="${avatarUrl}"></div></div>`;
    const liveAvatar = target.querySelector<HTMLImageElement>('img')!;
    const assetLoader = vi
      .fn<(url: string) => Promise<string>>()
      .mockResolvedValue(fullAvatarDataUrl);
    const renderer = vi
      .fn<typeof toBlob>()
      .mockImplementation(async (snapshot) => {
        expect(snapshot.querySelector<HTMLImageElement>('img')?.src).toBe(
          fullAvatarDataUrl,
        );
        expect(liveAvatar.src).toBe(avatarUrl);
        return new Blob(['png'], { type: 'image/png' });
      });

    await createGiftScreenshot(target, { assetLoader, renderer });

    expect(assetLoader).toHaveBeenCalledOnce();
    expect(assetLoader).toHaveBeenCalledWith(fullAvatarUrl);
    expect(liveAvatar.src).toBe(avatarUrl);
  });

  it('keeps rendering when a non-critical Steam image cannot be fetched', async () => {
    const imageUrl = 'https://cdn.example.com/unavailable.jpg';
    const target = document.createElement('section');
    target.innerHTML = `<img src="${imageUrl}">`;
    target.style.backgroundImage = `url("${imageUrl}")`;
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const assetLoader = vi
      .fn<(url: string) => Promise<string>>()
      .mockRejectedValue(new Error('invalid-image-url'));
    const renderer = vi
      .fn<typeof toBlob>()
      .mockImplementation(async (snapshot) => {
        expect(snapshot.querySelector<HTMLImageElement>('img')?.src).toMatch(
          /^data:image\/gif/,
        );
        expect(snapshot.style.backgroundImage).toBe('none');
        return new Blob(['png'], { type: 'image/png' });
      });

    await expect(
      createGiftScreenshot(target, { assetLoader, renderer }),
    ).resolves.toBeInstanceOf(Blob);
    expect(warning).toHaveBeenCalledWith(
      '[Steam Gift Pro] Skipped screenshot asset',
      imageUrl,
      expect.any(Error),
    );
  });

  it('falls back to the original avatar when the full-size image times out', async () => {
    const avatarUrl =
      'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7.jpg';
    const fullAvatarUrl =
      'https://avatars.akamai.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7_full.jpg';
    const fallbackDataUrl = 'data:image/jpeg;base64,bG93';
    const target = document.createElement('section');
    target.innerHTML = `<div class="signature_line"><div class="playerAvatar"><img src="${avatarUrl}"></div></div>`;
    const assetLoader = vi.fn<(url: string) => Promise<string>>((url) => {
      if (url === fullAvatarUrl) return new Promise(() => undefined);
      return Promise.resolve(fallbackDataUrl);
    });
    const renderer = vi
      .fn<typeof toBlob>()
      .mockImplementation(async (snapshot) => {
        expect(snapshot.querySelector<HTMLImageElement>('img')?.src).toBe(
          fallbackDataUrl,
        );
        return new Blob(['png'], { type: 'image/png' });
      });

    await createGiftScreenshot(target, {
      assetLoader,
      avatarTimeoutMs: 1,
      renderer,
    });

    expect(assetLoader.mock.calls.map(([url]) => url)).toEqual([
      fullAvatarUrl,
      avatarUrl,
    ]);
  });

  it('compacts the gift controls only while rendering', async () => {
    const target = document.createElement('section');
    target.innerHTML = `
      <div class="gift_controls" style="margin-top: 70px; padding-top: 25px; padding-bottom: 25px">
        <p style="margin-bottom: 10px">2026年7月26日に提供</p>
        <p class="gift_status">ステータス：未有効化</p>
        <div class="gift_controls_buttons">ギフトを受け取る</div>
      </div>
    `;
    const controls = target.querySelector<HTMLElement>('.gift_controls')!;
    const receivedDate = controls.querySelector<HTMLElement>('p')!;
    const status = controls.querySelector<HTMLElement>('.gift_status')!;
    const actions = controls.querySelector<HTMLElement>(
      '.gift_controls_buttons',
    )!;
    const renderer = vi
      .fn<typeof toBlob>()
      .mockImplementation(async (snapshot) => {
        const snapshotControls =
          snapshot.querySelector<HTMLElement>('.gift_controls')!;
        const snapshotDate = snapshotControls.querySelector<HTMLElement>('p')!;
        const snapshotStatus =
          snapshotControls.querySelector<HTMLElement>('.gift_status')!;
        const snapshotActions = snapshotControls.querySelector<HTMLElement>(
          '.gift_controls_buttons',
        )!;
        expect(snapshotControls.style.getPropertyValue('margin-top')).toBe(
          '12px',
        );
        expect(snapshotControls.style.getPropertyValue('padding-top')).toBe(
          '14px',
        );
        expect(snapshotControls.style.getPropertyValue('padding-bottom')).toBe(
          '14px',
        );
        expect(snapshotDate.style.getPropertyValue('margin-bottom')).toBe(
          '0px',
        );
        expect(snapshotStatus.style.getPropertyValue('display')).toBe('none');
        expect(snapshotActions.style.getPropertyValue('display')).toBe('none');
        expect(status.style.display).toBe('');
        expect(actions.style.display).toBe('');
        return new Blob(['png'], { type: 'image/png' });
      });

    await createGiftScreenshot(target, { renderer });

    expect(controls.style.marginTop).toBe('70px');
    expect(controls.style.paddingTop).toBe('25px');
    expect(controls.style.paddingBottom).toBe('25px');
    expect(receivedDate.style.marginBottom).toBe('10px');
    expect(status.style.display).toBe('');
    expect(actions.style.display).toBe('');
  });

  it('rejects an empty render result', async () => {
    const renderer = vi.fn<typeof toBlob>().mockResolvedValue(null);
    await expect(
      createGiftScreenshot(document.createElement('section'), { renderer }),
    ).rejects.toThrow('Could not create the gift screenshot');
  });

  it('downloads through an attached Blob URL and releases it', () => {
    vi.useFakeTimers();
    const blob = new Blob(['png'], { type: 'image/png' });
    const createObjectURL = vi.fn<typeof URL.createObjectURL>(
      () => 'blob:gift-screenshot',
    );
    const revokeObjectURL = vi.fn<typeof URL.revokeObjectURL>();
    Object.defineProperties(URL, {
      createObjectURL: { configurable: true, value: createObjectURL },
      revokeObjectURL: { configurable: true, value: revokeObjectURL },
    });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(document.body.contains(this)).toBe(true);
        expect(this.download).toBe('Portal 2.png');
        expect(this.href).toBe('blob:gift-screenshot');
      });

    downloadGiftScreenshot(blob, 'Portal 2.png');

    expect(anchorClick).toHaveBeenCalledOnce();
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(OBJECT_URL_REVOKE_DELAY_MS - 1);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:gift-screenshot');
  });
});
