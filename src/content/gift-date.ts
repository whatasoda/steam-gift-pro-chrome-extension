export const GIFT_DATE_SELECTOR = '.pending_gifts_header span';

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const;

interface ParsedDateParts {
  day: number;
  month: number;
  year?: number;
}

export const parseGiftReceivedDate = (text: string, now = new Date()) => {
  const parts = parseDateParts(text);
  if (!parts) return null;

  const year = parts.year ?? inferMostRecentYear(parts.month, parts.day, now);
  const date = new Date(year, parts.month - 1, parts.day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== parts.month - 1 ||
    date.getDate() !== parts.day
  ) {
    return null;
  }
  return date;
};

export const addYearToGiftDateText = (text: string, now = new Date()) => {
  if (hasYear(text)) return text;
  const date = parseGiftReceivedDate(text, now);
  if (!date) return text;

  const year = date.getFullYear();
  if (/\d{1,2}月\d{1,2}日/.test(text)) {
    return text.replace(/(\d{1,2}月\d{1,2}日)/, `${year}年$1`);
  }

  const englishDate = findEnglishDate(text);
  return englishDate
    ? text.replace(englishDate, `${englishDate}, ${year}`)
    : text;
};

export const enhanceGiftReceivedDateYears = (
  root: ParentNode,
  now = new Date(),
) => {
  root.querySelectorAll<HTMLElement>(GIFT_DATE_SELECTOR).forEach((element) => {
    const text = element.textContent ?? '';
    const enhanced = addYearToGiftDateText(text, now);
    if (enhanced !== text) element.textContent = enhanced;
  });
};

export const findGiftReceivedDate = (
  giftContainer: HTMLElement,
  now = new Date(),
) => {
  const nested = giftContainer.querySelector<HTMLElement>(GIFT_DATE_SELECTOR);
  if (nested?.textContent)
    return parseGiftReceivedDate(nested.textContent, now);

  let sibling = giftContainer.previousElementSibling;
  while (sibling) {
    const header = sibling.matches('.pending_gifts_header')
      ? sibling.querySelector<HTMLElement>('span')
      : sibling.querySelector<HTMLElement>(GIFT_DATE_SELECTOR);
    if (header?.textContent) {
      return parseGiftReceivedDate(header.textContent, now);
    }
    if (sibling.matches('.pending_gift, [data-testid="gift-card"]')) break;
    sibling = sibling.previousElementSibling;
  }

  return null;
};

const parseDateParts = (text: string): ParsedDateParts | null => {
  const japanese = text.match(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日/);
  if (japanese) {
    return {
      day: Number(japanese[3]),
      month: Number(japanese[2]),
      ...(japanese[1] ? { year: Number(japanese[1]) } : {}),
    };
  }

  const englishDate = findEnglishDate(text);
  if (!englishDate) return null;
  const monthName = MONTH_NAMES.find((month) =>
    englishDate.toLowerCase().includes(month.slice(0, 3)),
  );
  if (!monthName) return null;

  const year = text.match(/\b(\d{4})\b/)?.[1];
  const day = englishDate.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/i)?.[1];
  if (!day) return null;

  return {
    day: Number(day),
    month: MONTH_NAMES.indexOf(monthName) + 1,
    ...(year ? { year: Number(year) } : {}),
  };
};

const findEnglishDate = (text: string) =>
  text.match(
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?\b/i,
  )?.[0] ??
  text.match(
    /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b/i,
  )?.[0] ??
  null;

const inferMostRecentYear = (month: number, day: number, now: Date) => {
  const currentYear = now.getFullYear();
  const candidate = new Date(currentYear, month - 1, day);
  return candidate.getTime() > now.getTime() ? currentYear - 1 : currentYear;
};

const hasYear = (text: string) => /(?:19|20)\d{2}(?:年|\b)/.test(text);
