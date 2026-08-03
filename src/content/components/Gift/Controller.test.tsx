import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendMessage } from '../../../lib/messaging';
import { Controller } from './Controller';

const settingsMocks = vi.hoisted(() => ({
  screenshot: { getValue: vi.fn<() => Promise<string>>() },
  thumbnail: { getValue: vi.fn<() => Promise<string>>() },
}));

vi.mock('../../../lib/messaging', () => ({
  sendMessage: vi.fn<(type: string, data: unknown) => Promise<unknown>>(),
}));

vi.mock('../../../lib/settings', () => ({
  screenshotFilenameTemplateSetting: settingsMocks.screenshot,
  thumbnailFilenameTemplateSetting: settingsMocks.thumbnail,
}));

const storeLink = 'https://store.steampowered.com/app/620/Portal_2/';
const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL',
);
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'revokeObjectURL',
);
const sendMessageMock = vi.mocked(sendMessage);
const getThumbnailFilenameTemplateMock = settingsMocks.thumbnail.getValue;

let steamContainer: HTMLElement;
let contentBox: HTMLElement;

beforeEach(() => {
  sendMessageMock.mockReset();
  getThumbnailFilenameTemplateMock.mockReset().mockResolvedValue('{game}');
  settingsMocks.screenshot.getValue.mockReset().mockResolvedValue('{game}');
  steamContainer = document.createElement('div');
  steamContainer.innerHTML = `
    <div id="pending_gift_iteminfo_123_content"></div>
    <img id="pending_gift_iteminfo_123_item_icon" />
  `;
  document.body.appendChild(steamContainer);
  contentBox = steamContainer.querySelector<HTMLElement>(
    '#pending_gift_iteminfo_123_content',
  )!;
});

afterEach(() => {
  cleanup();
  steamContainer.remove();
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

const renderController = (receivedDate?: Date) =>
  render(
    <Controller
      id="123"
      title="Portal 2"
      storeItem={{ id: '620', type: 'app', url: storeLink }}
      container={steamContainer}
      contentBox={contentBox}
      receivedDate={receivedDate}
    />,
  );

const renderBundleController = () =>
  render(
    <Controller
      id="123"
      title="Multiplayer"
      storeItem={{
        id: '46115',
        type: 'bundle',
        url: 'https://store.steampowered.com/bundle/46115/_/',
      }}
      container={steamContainer}
      contentBox={contentBox}
    />,
  );

describe('Controller', () => {
  it('shows store, screenshot, and thumbnail controls in that order', () => {
    renderController();

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(
      ['ストアページ', 'スクリーンショット', 'サムネイル'],
    );
  });

  it('opens the store page from the injected button and thumbnail', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderController();

    fireEvent.click(screen.getByText('ストアページ'));
    fireEvent.click(steamContainer.querySelector('img')!);

    expect(open).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenCalledWith(storeLink, '_blank');
  });

  it('downloads the Steam header image with the gift title', async () => {
    sendMessageMock.mockResolvedValue({
      ok: true,
      body: btoa('thumbnail'),
      contentType: 'image/jpeg',
    });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('Portal 2.jpg');
        expect(this.href).toBe('blob:steam-thumbnail');
      });
    Object.defineProperties(URL, {
      createObjectURL: {
        configurable: true,
        value: vi.fn<typeof URL.createObjectURL>(() => 'blob:steam-thumbnail'),
      },
      revokeObjectURL: {
        configurable: true,
        value: vi.fn<typeof URL.revokeObjectURL>(),
      },
    });
    renderController();

    fireEvent.click(screen.getByText('サムネイル'));

    await waitFor(() => expect(anchorClick).toHaveBeenCalledOnce());
    expect(sendMessageMock).toHaveBeenCalledWith('getSteamHeader', {
      appId: '620',
      imageUrl: undefined,
      storeUrl: storeLink,
    });
    expect(await screen.findByText('サムネイル')).toBeInTheDocument();
  });

  it('uses the received date in a customized gift filename', async () => {
    getThumbnailFilenameTemplateMock.mockResolvedValue('{date}_{game}');
    sendMessageMock.mockResolvedValue({
      ok: true,
      body: btoa('thumbnail'),
      contentType: 'image/jpeg',
    });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('2025-12-31_Portal 2.jpg');
      });
    Object.defineProperties(URL, {
      createObjectURL: {
        configurable: true,
        value: vi.fn<typeof URL.createObjectURL>(() => 'blob:steam-thumbnail'),
      },
      revokeObjectURL: {
        configurable: true,
        value: vi.fn<typeof URL.revokeObjectURL>(),
      },
    });
    renderController(new Date(2025, 11, 31));

    fireEvent.click(screen.getByText('サムネイル'));

    await waitFor(() => expect(anchorClick).toHaveBeenCalledOnce());
  });

  it('shows a retry action when the background request fails', async () => {
    sendMessageMock.mockResolvedValue({
      ok: false,
      error: 'http-error',
    });
    renderController();

    fireEvent.click(screen.getByText('サムネイル'));

    expect(await screen.findByText('保存失敗（再試行）')).toBeInTheDocument();
  });

  it('does not start a second request while a download is in progress', () => {
    sendMessageMock.mockImplementation(() => new Promise(() => undefined));
    renderController();
    const button = screen.getByText('サムネイル');

    fireEvent.click(button);
    fireEvent.click(button);

    expect(sendMessageMock).toHaveBeenCalledOnce();
  });

  it('shows screenshot and thumbnail selection controls for a bundle', () => {
    renderBundleController();

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(
      ['ストアページ', 'スクリーンショット', 'サムネイル'],
    );
  });

  it('loads bundle items and downloads one selected header without a ZIP', async () => {
    sendMessageMock.mockImplementation(async (type) => {
      if (type === 'getSteamBundle') {
        return {
          ok: true,
          items: [
            {
              appId: '703940',
              title: 'Ball 2D: Soccer Online',
              storeUrl: 'https://store.steampowered.com/app/703940/',
            },
            {
              appId: '485610',
              title: 'Soccer Online: Ball 3D',
              storeUrl: 'https://store.steampowered.com/app/485610/',
            },
          ],
        };
      }
      return {
        ok: true,
        body: btoa('thumbnail'),
        contentType: 'image/jpeg',
      };
    });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('Ball 2D_ Soccer Online.jpg');
      });
    Object.defineProperties(URL, {
      createObjectURL: {
        configurable: true,
        value: vi.fn<typeof URL.createObjectURL>(() => 'blob:bundle-thumbnail'),
      },
      revokeObjectURL: {
        configurable: true,
        value: vi.fn<typeof URL.revokeObjectURL>(),
      },
    });
    renderBundleController();

    fireEvent.click(screen.getByText('サムネイル'));
    const secondItem = await screen.findByRole('checkbox', {
      name: 'Soccer Online: Ball 3D',
    });
    fireEvent.click(secondItem);
    fireEvent.click(screen.getByText('1件を保存'));

    await waitFor(() => expect(anchorClick).toHaveBeenCalledOnce());
    expect(sendMessageMock).toHaveBeenCalledWith('getSteamBundle', {
      bundleId: '46115',
      storeUrl: 'https://store.steampowered.com/bundle/46115/_/',
    });
    expect(sendMessageMock).toHaveBeenCalledWith('getSteamHeader', {
      appId: '703940',
      storeUrl: 'https://store.steampowered.com/app/703940/',
    });
  });
});
