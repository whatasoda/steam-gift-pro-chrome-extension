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

export const downloadSteamHeader = (blob: Blob, filename: string) => {
  const objectUrl = URL.createObjectURL(blob);
  const downloader = document.createElement('a');
  downloader.href = objectUrl;
  downloader.download = filename;
  downloader.click();

  setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
};
