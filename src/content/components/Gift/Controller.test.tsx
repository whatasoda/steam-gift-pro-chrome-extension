import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Controller } from './Controller';

const storeLink = 'https://store.steampowered.com/app/620/Portal_2/';
const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL',
);

let steamContainer: HTMLElement;
let contentBox: HTMLElement;

beforeEach(() => {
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
});

const restoreUrlMethod = (
  name: 'createObjectURL',
  descriptor?: PropertyDescriptor,
) => {
  if (descriptor) Object.defineProperty(URL, name, descriptor);
  else Reflect.deleteProperty(URL, name);
};

const renderController = () =>
  render(
    <Controller
      id={123}
      title="Portal 2"
      link={storeLink}
      container={steamContainer}
      contentBox={contentBox}
    />,
  );

describe('Controller', () => {
  it('opens the store page from the injected button and thumbnail', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderController();

    fireEvent.click(screen.getByText('ストアページ'));
    fireEvent.click(steamContainer.querySelector('img')!);

    expect(open).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenCalledWith(storeLink, '_blank');
  });

  it('downloads the Steam header image with the gift title', async () => {
    const fetchMock = vi.spyOn(window, 'fetch').mockResolvedValue(
      new Response('thumbnail', {
        headers: { 'content-type': 'image/jpeg' },
      }),
    );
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
    });
    renderController();

    fireEvent.click(screen.getByText('サムネ保存'));

    await waitFor(() => expect(anchorClick).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledWith(
      'https://cdn.akamai.steamstatic.com/steam/apps/620/header.jpg',
    );
  });
});
