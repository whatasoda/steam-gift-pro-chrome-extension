import type { SteamHeaderResult } from '../lib/messaging';

type SuccessfulSteamHeader = Extract<SteamHeaderResult, { ok: true }>;

export const createSteamHeaderBlob = ({
  body,
  contentType,
}: SuccessfulSteamHeader) => {
  const binary = atob(body);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: contentType });
};

export const downloadSteamHeader = (blob: Blob, giftTitle: string) => {
  const objectUrl = URL.createObjectURL(blob);
  const downloader = document.createElement('a');
  downloader.href = objectUrl;
  downloader.download = `${sanitizeFilename(giftTitle)}.jpg`;
  downloader.click();

  setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
};

export const sanitizeFilename = (value: string) => {
  const withoutControlCharacters = Array.from(value, (character) =>
    character.charCodeAt(0) < 32 ? '_' : character,
  ).join('');
  const sanitized = withoutControlCharacters
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim()
    .slice(0, 180);

  return sanitized || 'steam-header';
};
