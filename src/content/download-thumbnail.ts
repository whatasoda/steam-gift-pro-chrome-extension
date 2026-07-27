import type { SteamHeaderResult } from '../lib/messaging';
import { downloadBlob } from './download-blob';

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
  downloadBlob(blob, filename);
};
