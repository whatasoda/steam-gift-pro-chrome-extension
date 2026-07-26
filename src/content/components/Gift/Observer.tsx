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
  const id = Number(
    contentBox.id.slice(/* pending_gift_iteminfo_ */ 22, -8 /* _content */),
  );
  const container =
    contentBox.parentElement?.parentElement?.parentElement?.parentElement;
  if (!container || !Number.isInteger(id)) return null;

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

  const action = data.actions.find(
    ({ link }) =>
      typeof link === 'string' &&
      link.startsWith('https://store.steampowered.com/app/'),
  );
  if (!action) return null;

  const receivedDate = findGiftReceivedDate(container);

  return {
    id,
    title: data.name,
    link: action.link,
    contentBox,
    container,
    ...(receivedDate ? { receivedDate } : {}),
  };
};
