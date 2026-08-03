import { zipSync } from 'fflate';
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

interface SteamHeaderArchiveEntry {
  blob: Blob;
  filename: string;
}

export const createSteamHeaderArchive = async (
  entries: SteamHeaderArchiveEntry[],
) => {
  const files: Record<string, Uint8Array> = {};
  const usedNames = new Set<string>();
  for (const { blob, filename } of entries) {
    const uniqueFilename = makeUniqueFilename(filename, usedNames);
    files[uniqueFilename] = new Uint8Array(await blob.arrayBuffer());
  }

  // JPEG headers are already compressed; deflating them adds CPU cost without
  // materially reducing the archive.
  const archive = Uint8Array.from(zipSync(files, { level: 0 }));
  return new Blob([archive], { type: 'application/zip' });
};

const makeUniqueFilename = (filename: string, usedNames: Set<string>) => {
  if (!usedNames.has(filename)) {
    usedNames.add(filename);
    return filename;
  }

  const extensionIndex = filename.lastIndexOf('.');
  const base =
    extensionIndex > 0 ? filename.slice(0, extensionIndex) : filename;
  const extension = extensionIndex > 0 ? filename.slice(extensionIndex) : '';
  let index = 2;
  let candidate = `${base} (${index})${extension}`;
  while (usedNames.has(candidate)) {
    index += 1;
    candidate = `${base} (${index})${extension}`;
  }
  usedNames.add(candidate);
  return candidate;
};
