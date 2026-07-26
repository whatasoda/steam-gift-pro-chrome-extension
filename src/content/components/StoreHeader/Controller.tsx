import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useThumbnailDownload } from '../../use-thumbnail-download';
import { SteamButton } from '../Button';
import type { StoreHeaderItem } from './Observer';

export const Controller = ({
  appId,
  container,
  imageUrl,
  title,
}: StoreHeaderItem) => {
  const [portalContainer] = useState(() => document.createElement('div'));
  const download = useThumbnailDownload({ appId, imageUrl, title });

  useEffect(() => {
    portalContainer.dataset.steamGiftPro = 'store-header-controls';
    portalContainer.style.marginTop = '8px';
    container.appendChild(portalContainer);
    return () => portalContainer.remove();
  }, [container, portalContainer]);

  return createPortal(
    <SteamButton
      disabled={download.disabled}
      text={download.text}
      onClick={download.download}
      variant="store"
    />,
    portalContainer,
  );
};
