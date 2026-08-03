import { useCallback, useRef, useState } from 'react';
import { createDownloadFilename } from '../lib/filename-template';
import { screenshotFilenameTemplateSetting } from '../lib/settings';
import {
  createGiftScreenshot,
  downloadGiftScreenshot,
} from './gift-screenshot';

type ScreenshotState = 'idle' | 'capturing' | 'error';

interface GiftScreenshotOptions {
  filenameId: string;
  receivedDate?: Date;
  target: HTMLElement;
  title: string;
}

export const useGiftScreenshot = ({
  filenameId,
  receivedDate,
  target,
  title,
}: GiftScreenshotOptions) => {
  const [state, setState] = useState<ScreenshotState>('idle');
  const captureInProgress = useRef(false);

  const capture = useCallback(async () => {
    if (captureInProgress.current) return;

    captureInProgress.current = true;
    setState('capturing');
    try {
      const [blob, template] = await Promise.all([
        createGiftScreenshot(target),
        screenshotFilenameTemplateSetting.getValue(),
      ]);
      const filename = createDownloadFilename(
        template,
        {
          appId: filenameId,
          date: receivedDate ?? new Date(),
          game: title,
        },
        'png',
      );
      downloadGiftScreenshot(blob, filename);
      setState('idle');
    } catch (error) {
      console.error('[Steam Gift Pro] Screenshot failed', error);
      setState('error');
    } finally {
      captureInProgress.current = false;
    }
  }, [filenameId, receivedDate, target, title]);

  return {
    capture,
    disabled: state === 'capturing',
    text: {
      idle: 'スクリーンショット',
      capturing: '撮影中…',
      error: '撮影失敗（再試行）',
    }[state],
  };
};
