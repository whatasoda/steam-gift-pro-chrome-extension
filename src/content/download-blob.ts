export const OBJECT_URL_REVOKE_DELAY_MS = 60_000;

export const downloadBlob = (blob: Blob, filename: string) => {
  const objectUrl = URL.createObjectURL(blob);
  const downloader = document.createElement('a');
  downloader.href = objectUrl;
  downloader.download = filename;
  downloader.hidden = true;
  document.body.appendChild(downloader);
  downloader.click();
  downloader.remove();

  // Chrome on Windows may consume larger Blob URLs after the click task ends.
  // Revoking immediately can turn an otherwise valid download into a failure.
  setTimeout(() => URL.revokeObjectURL(objectUrl), OBJECT_URL_REVOKE_DELAY_MS);
};
