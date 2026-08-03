import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSteamHeaderArchive,
  createSteamHeaderBlob,
  downloadSteamHeader,
} from './download-thumbnail';
import { unzipSync } from 'fflate';
import { OBJECT_URL_REVOKE_DELAY_MS } from './download-blob';
import { sanitizeFilename } from '../lib/filename-template';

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

describe('thumbnail download', () => {
  it('reconstructs the exact binary image', async () => {
    const bytes = Uint8Array.from([0, 1, 127, 128, 255]);

    const blob = createSteamHeaderBlob({
      ok: true,
      body: btoa(String.fromCharCode(...bytes)),
      contentType: 'image/jpeg',
    });

    expect(blob.type).toBe('image/jpeg');
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(bytes);
  });

  it('downloads with a safe filename and releases the object URL', () => {
    vi.useFakeTimers();
    const createObjectURL = vi.fn<typeof URL.createObjectURL>(
      () => 'blob:steam-header',
    );
    const revokeObjectURL = vi.fn<typeof URL.revokeObjectURL>();
    Object.defineProperties(URL, {
      createObjectURL: { configurable: true, value: createObjectURL },
      revokeObjectURL: { configurable: true, value: revokeObjectURL },
    });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('Portal_ 2_.jpg');
        expect(this.href).toBe('blob:steam-header');
      });
    const blob = new Blob(['thumbnail'], { type: 'image/jpeg' });

    downloadSteamHeader(blob, 'Portal_ 2_.jpg');

    expect(anchorClick).toHaveBeenCalledOnce();
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(OBJECT_URL_REVOKE_DELAY_MS - 1);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:steam-header');
  });

  it('stores multiple headers in a ZIP and preserves duplicate filenames', async () => {
    const archive = await createSteamHeaderArchive([
      { blob: new Blob(['first']), filename: 'Game.jpg' },
      { blob: new Blob(['second']), filename: 'Game.jpg' },
    ]);

    expect(archive.type).toBe('application/zip');
    const files = unzipSync(new Uint8Array(await archive.arrayBuffer()));
    expect(new TextDecoder().decode(files['Game.jpg'])).toBe('first');
    expect(new TextDecoder().decode(files['Game (2).jpg'])).toBe('second');
  });

  it.each([
    ['Portal 2', 'Portal 2'],
    ['bad/name:*', 'bad_name__'],
    ['...   ', 'steam-header'],
    ['', 'steam-header'],
  ])('sanitizes %j as %j', (input, expected) => {
    expect(sanitizeFilename(input)).toBe(expected);
  });
});
