import { useCallback, useMemo, useState } from 'react';
import { createDownloadFilename } from '../lib/filename-template';
import { sendMessage, type SteamBundleItem } from '../lib/messaging';
import { thumbnailFilenameTemplateSetting } from '../lib/settings';
import { SteamButton } from './components/Button';
import { downloadBlob } from './download-blob';
import {
  createSteamHeaderArchive,
  createSteamHeaderBlob,
  downloadSteamHeader,
} from './download-thumbnail';

type BundleThumbnailState =
  'idle' | 'loading' | 'ready' | 'downloading' | 'error';

interface BundleThumbnailControlProps {
  bundleId: string;
  bundleTitle: string;
  receivedDate?: Date;
  storeUrl: string;
}

export const BundleThumbnailControl = ({
  bundleId,
  bundleTitle,
  receivedDate,
  storeUrl,
}: BundleThumbnailControlProps) => {
  const [items, setItems] = useState<SteamBundleItem[]>([]);
  const [selectedAppIds, setSelectedAppIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [state, setState] = useState<BundleThumbnailState>('idle');
  const [open, setOpen] = useState(false);

  const selectedItems = useMemo(
    () => items.filter(({ appId }) => selectedAppIds.has(appId)),
    [items, selectedAppIds],
  );

  const togglePicker = useCallback(async () => {
    if (open) {
      setOpen(false);
      return;
    }
    if (items.length > 0) {
      setOpen(true);
      return;
    }

    setState('loading');
    try {
      const result = await sendMessage('getSteamBundle', {
        bundleId,
        storeUrl,
      });
      if (!result.ok) throw new Error(result.error);
      setItems(result.items);
      setSelectedAppIds(new Set(result.items.map(({ appId }) => appId)));
      setOpen(true);
      setState('ready');
    } catch (error) {
      console.error('[Steam Gift Pro] Bundle loading failed', error);
      setState('error');
    }
  }, [bundleId, items.length, open, storeUrl]);

  const toggleItem = useCallback((appId: string) => {
    setSelectedAppIds((current) => {
      const next = new Set(current);
      if (next.has(appId)) next.delete(appId);
      else next.add(appId);
      return next;
    });
    setState('ready');
  }, []);

  const toggleAll = useCallback(() => {
    setSelectedAppIds((current) =>
      current.size === items.length
        ? new Set()
        : new Set(items.map(({ appId }) => appId)),
    );
    setState('ready');
  }, [items]);

  const downloadSelected = useCallback(async () => {
    if (selectedItems.length === 0 || state === 'downloading') return;

    setState('downloading');
    try {
      const template = await thumbnailFilenameTemplateSetting.getValue();
      const date = receivedDate ?? new Date();
      const headers: { blob: Blob; filename: string }[] = [];

      // Fetching every header concurrently can multiply the service worker's
      // base64 memory usage for large bundles.
      for (const item of selectedItems) {
        const result = await sendMessage('getSteamHeader', {
          appId: item.appId,
          storeUrl: item.storeUrl,
        });
        if (!result.ok) throw new Error(result.error);
        headers.push({
          blob: createSteamHeaderBlob(result),
          filename: createDownloadFilename(template, {
            appId: item.appId,
            date,
            game: item.title,
          }),
        });
      }

      if (headers.length === 1) {
        downloadSteamHeader(headers[0].blob, headers[0].filename);
      } else {
        const archive = await createSteamHeaderArchive(headers);
        const filename = createDownloadFilename(
          template,
          { appId: bundleId, date, game: bundleTitle },
          'zip',
        );
        downloadBlob(archive, filename);
      }
      setState('ready');
    } catch (error) {
      console.error('[Steam Gift Pro] Bundle thumbnail download failed', error);
      setState('error');
    }
  }, [bundleId, bundleTitle, receivedDate, selectedItems, state]);

  const pickerButtonText =
    state === 'loading'
      ? '読込中…'
      : items.length === 0 && state === 'error'
        ? '読込失敗（再試行）'
        : open
          ? 'サムネイルを閉じる'
          : 'サムネイル';
  const downloadButtonText =
    selectedItems.length === 0
      ? '項目を選択してください'
      : state === 'downloading'
        ? '保存中…'
        : state === 'error'
          ? '保存失敗（再試行）'
          : selectedItems.length === 1
            ? '1件を保存'
            : `${selectedItems.length}件をZIPで保存`;

  return (
    <>
      <SteamButton
        disabled={state === 'loading' || state === 'downloading'}
        text={pickerButtonText}
        onClick={togglePicker}
      />
      {open && (
        <div
          role="group"
          aria-label="バンドル内のサムネイル"
          style={{
            background: '#101822',
            border: '1px solid #3c6c96',
            boxSizing: 'border-box',
            color: '#d6d7d8',
            padding: '10px',
            width: '290px',
          }}
        >
          {items.length > 1 && (
            <label
              style={{
                alignItems: 'center',
                display: 'flex',
                gap: '8px',
                marginBottom: '8px',
              }}
            >
              <input
                aria-label="すべて選択"
                type="checkbox"
                checked={selectedAppIds.size === items.length}
                disabled={state === 'downloading'}
                onChange={toggleAll}
              />
              <span>すべて選択</span>
            </label>
          )}
          <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {items.map((item) => (
              <label
                key={item.appId}
                style={{
                  alignItems: 'flex-start',
                  display: 'flex',
                  gap: '8px',
                  marginBottom: '8px',
                }}
              >
                <input
                  aria-label={item.title}
                  type="checkbox"
                  checked={selectedAppIds.has(item.appId)}
                  disabled={state === 'downloading'}
                  onChange={() => toggleItem(item.appId)}
                />
                <span>
                  {item.title}
                  <small style={{ display: 'block', opacity: 0.7 }}>
                    App {item.appId}
                  </small>
                </span>
              </label>
            ))}
          </div>
          <SteamButton
            disabled={selectedItems.length === 0 || state === 'downloading'}
            text={downloadButtonText}
            onClick={downloadSelected}
          />
        </div>
      )}
    </>
  );
};
