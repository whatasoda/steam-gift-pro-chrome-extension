import { useCallback, useRef, useState } from 'react';
import { createDownloadFilename } from '../lib/filename-template';
import { sendMessage } from '../lib/messaging';
import { filenameTemplateSetting } from '../lib/settings';
import {
  createSteamHeaderBlob,
  downloadSteamHeader,
} from './download-thumbnail';

type DownloadState = 'idle' | 'downloading' | 'error';

interface ThumbnailDownloadOptions {
  appId: string;
  imageUrl?: string;
  receivedDate?: Date;
  title: string;
}

export const useThumbnailDownload = ({
  appId,
  imageUrl,
  receivedDate,
  title,
}: ThumbnailDownloadOptions) => {
  const [state, setState] = useState<DownloadState>('idle');
  const downloadInProgress = useRef(false);

  const download = useCallback(async () => {
    if (downloadInProgress.current) return;

    downloadInProgress.current = true;
    setState('downloading');
    try {
      const [result, template] = await Promise.all([
        sendMessage('getSteamHeader', { appId, imageUrl }),
        filenameTemplateSetting.getValue(),
      ]);
      if (!result.ok) {
        setState('error');
        return;
      }

      const filename = createDownloadFilename(template, {
        appId,
        date: receivedDate ?? new Date(),
        game: title,
      });
      downloadSteamHeader(createSteamHeaderBlob(result), filename);
      setState('idle');
    } catch {
      setState('error');
    } finally {
      downloadInProgress.current = false;
    }
  }, [appId, imageUrl, receivedDate, title]);

  return {
    disabled: state === 'downloading',
    download,
    text: {
      idle: 'サムネ保存',
      downloading: '保存中…',
      error: '保存失敗（再試行）',
    }[state],
  };
};
