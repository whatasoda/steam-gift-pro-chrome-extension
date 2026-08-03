import { useEffect, useState } from 'react';
import {
  enhanceGiftReceivedDateYears,
  findGiftReceivedDate,
} from '../../gift-date';
import { Controller } from './Controller';

export const CONTENT_BOX_SELECTOR =
  'div[id^="pending_gift_iteminfo_"][id$="_content"]';
export const TITLE_SELECTOR =
  'h1[id^="pending_gift_iteminfo_"][id$="_item_name"]';
export const THUMBNAIL_SELECTOR =
  'img[id^="pending_gift_iteminfo_"][id$="_item_icon"]';

export const GiftObserver = () => {
  const [giftItems, setGiftItems] = useState<GiftItem[]>([]);

  useEffect(() => {
    const addGiftItem = (contentBox: HTMLElement) => {
      const item = parseGiftItem(contentBox);
      if (!item) return;

      setGiftItems((current) =>
        current.some(({ id }) => id === item.id) ? current : [...current, item],
      );
    };

    const observer = new MutationObserver((records) => {
      records.forEach(({ addedNodes }) => {
        forEachBoxElement(addedNodes, addGiftItem);
      });
      enhanceGiftReceivedDateYears(document);
    });
    observer.observe(document, { childList: true, subtree: true });
    forEachBoxElement(document.body.childNodes, addGiftItem);
    enhanceGiftReceivedDateYears(document);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <>
      {giftItems.map((giftItem) => (
        <Controller key={giftItem.id} {...giftItem} />
      ))}
    </>
  );
};

const forEachBoxElement = (
  nodes: NodeList,
  callback: (node: HTMLElement) => void,
) => {
  nodes.forEach((node) => {
    if (node instanceof HTMLElement) {
      if (node.matches(CONTENT_BOX_SELECTOR)) callback(node);
      node
        .querySelectorAll<HTMLElement>(CONTENT_BOX_SELECTOR)
        .forEach(callback);
    }
  });
};

interface GiftRawInfo {
  id: string;
  name: string;
  actions: { name: string; link: string }[];
}

export const parseGiftItem = (contentBox: HTMLElement): GiftItem | null => {
  const id = contentBox.id.match(/^pending_gift_iteminfo_(\d+)_content$/)?.[1];
  const container =
    contentBox.parentElement?.parentElement?.parentElement?.parentElement;
  if (!container || !id) return null;

  const dataJson = Array.from(container.querySelectorAll('script'))
    .map(
      (script) =>
        script.textContent?.match(
          /(?<=^\s*BuildHover\(\s*'pending_gift_iteminfo_\d+',\s*).+(?=,\s*UserYou\s*\);$)/m,
        )?.[0] ?? null,
    )
    .find((value): value is string => value !== null);

  if (!dataJson) return null;

  let data: GiftRawInfo;
  try {
    data = JSON.parse(dataJson) as GiftRawInfo;
  } catch {
    return null;
  }

  if (!Array.isArray(data.actions) || typeof data.name !== 'string')
    return null;

  const storeItem = data.actions
    .map(({ link }) => parseGiftStoreItem(link))
    .find((item): item is GiftStoreItem => item !== null);
  if (!storeItem) return null;

  const receivedDate = findGiftReceivedDate(container);

  return {
    id,
    title: data.name,
    storeItem,
    contentBox,
    container,
    ...(receivedDate ? { receivedDate } : {}),
  };
};

export const parseGiftStoreItem = (rawUrl: unknown): GiftStoreItem | null => {
  if (typeof rawUrl !== 'string') return null;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  const match = url.pathname.match(/^\/(app|bundle|sub)\/(\d{1,10})(?:\/|$)/);
  if (
    !match ||
    url.protocol !== 'https:' ||
    url.hostname !== 'store.steampowered.com' ||
    url.port ||
    url.username ||
    url.password ||
    url.hash
  ) {
    return null;
  }

  return {
    id: match[2],
    type: match[1] as GiftStoreItem['type'],
    url: url.toString(),
  };
};
