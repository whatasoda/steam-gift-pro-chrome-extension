import { useEffect, useState } from 'react';
import { Controller } from './Controller';

export interface StoreHeaderItem {
  appId: string;
  container: HTMLElement;
  imageUrl: string;
  title: string;
}

export const StoreHeaderObserver = () => {
  const [item, setItem] = useState<StoreHeaderItem | null>(null);

  useEffect(() => {
    const update = () => setItem((current) => current ?? parseStoreHeader());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return item ? <Controller {...item} /> : null;
};

export const parseStoreHeader = (
  root: ParentNode = document,
  pathname = location.pathname,
): StoreHeaderItem | null => {
  const appId = pathname.match(/^\/app\/(\d+)(?:\/|$)/)?.[1];
  const image = root.querySelector<HTMLImageElement>(
    '#gameHeaderImageCtn .game_header_image_full',
  );
  const title = root.querySelector<HTMLElement>('#appHubAppName');
  const container = image?.closest<HTMLElement>('#gameHeaderImageCtn');
  const normalizedTitle = title?.textContent?.trim();

  if (!appId || !image?.src || !container || !normalizedTitle) return null;
  return { appId, container, imageUrl: image.src, title: normalizedTitle };
};
