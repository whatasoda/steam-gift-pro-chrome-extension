import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGiftScreenshot } from '../../use-gift-screenshot';
import { useThumbnailDownload } from '../../use-thumbnail-download';
import { SteamButton } from '../Button';
import { THUMBNAIL_SELECTOR } from './Observer';

export const Controller = ({
  container,
  title,
  link,
  receivedDate,
}: GiftItem) => {
  const [portalContainer] = useState(() => document.createElement('div'));
  const [, appId = ''] = link.match(/\/app\/(\d+)\//) ?? [];
  const download = useThumbnailDownload({
    appId,
    receivedDate,
    storeUrl: link,
    title,
  });
  const screenshot = useGiftScreenshot({
    appId,
    receivedDate,
    target: container,
    title,
  });

  const onStorePageOpen = useCallback(() => {
    window.open(link, '_blank');
  }, [link]);

  useEffect(() => {
    portalContainer.style.position = 'absolute';
    portalContainer.style.top = '0';
    portalContainer.style.right = '-30px';
    portalContainer.dataset.screenshotIgnore = 'true';
    container.style.position = 'relative';
    container.appendChild(portalContainer);
    const thumbnail =
      container.querySelector<HTMLHeadingElement>(THUMBNAIL_SELECTOR);
    if (thumbnail) {
      thumbnail.style.cursor = 'pointer';
      thumbnail.addEventListener('click', onStorePageOpen);
    }

    return () => {
      thumbnail?.removeEventListener('click', onStorePageOpen);
      portalContainer.remove();
    };
  }, [container, onStorePageOpen, portalContainer]);

  const children = (
    <div style={{ position: 'absolute', top: '0', left: '0', width: '190px' }}>
      <SteamButton text="ストアページ" onClick={onStorePageOpen} />
      <SteamButton
        disabled={screenshot.disabled}
        text={screenshot.text}
        onClick={screenshot.capture}
      />
      <SteamButton
        disabled={download.disabled}
        text={download.text}
        onClick={download.download}
      />
    </div>
  );

  return createPortal(children, portalContainer);
};
