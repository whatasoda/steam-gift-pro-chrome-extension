import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sendMessage } from '../../../lib/messaging';
import {
  createSteamHeaderBlob,
  downloadSteamHeader,
} from '../../download-thumbnail';
import { SteamButton } from '../Button';
import { THUMBNAIL_SELECTOR } from './Observer';

type DownloadState = 'idle' | 'downloading' | 'error';

export const Controller = ({ container, title, link }: GiftItem) => {
  const [portalContainer] = useState(() => document.createElement('div'));
  const [downloadState, setDownloadState] = useState<DownloadState>('idle');
  const downloadInProgress = useRef(false);

  const onStorePageOpen = useCallback(() => {
    window.open(link, '_blank');
  }, [link]);

  useEffect(() => {
    portalContainer.style.position = 'absolute';
    portalContainer.style.top = '0';
    portalContainer.style.right = '-30px';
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

  const onDownloadThumbnail = useCallback(async () => {
    const [, appId] = link.match(/\/app\/(\d+)\//) ?? [];
    if (!appId || downloadInProgress.current) return;

    downloadInProgress.current = true;
    setDownloadState('downloading');
    try {
      const result = await sendMessage('getSteamHeader', { appId });
      if (!result.ok) {
        setDownloadState('error');
        return;
      }

      downloadSteamHeader(createSteamHeaderBlob(result), title);
      setDownloadState('idle');
    } catch {
      setDownloadState('error');
    } finally {
      downloadInProgress.current = false;
    }
  }, [link, title]);

  const downloadButtonText = {
    idle: 'サムネ保存',
    downloading: '保存中…',
    error: '保存失敗（再試行）',
  }[downloadState];

  const children = (
    <div style={{ position: 'absolute', top: '0', left: '0', width: '190px' }}>
      <SteamButton text="ストアページ" onClick={onStorePageOpen} />
      <SteamButton
        disabled={downloadState === 'downloading'}
        text={downloadButtonText}
        onClick={onDownloadThumbnail}
      />
    </div>
  );

  return createPortal(children, portalContainer);
};
