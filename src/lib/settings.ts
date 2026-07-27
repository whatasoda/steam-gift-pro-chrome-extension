import { storage } from 'wxt/utils/storage';
import { DEFAULT_FILENAME_TEMPLATE } from './filename-template';

const legacyFilenameTemplateSetting = storage.defineItem<string | null>(
  'sync:filenameTemplate',
  { fallback: null },
);

const storedThumbnailFilenameTemplate = storage.defineItem<string | null>(
  'sync:thumbnailFilenameTemplate',
  { fallback: null },
);

const storedScreenshotFilenameTemplate = storage.defineItem<string | null>(
  'sync:screenshotFilenameTemplate',
  { fallback: null },
);

const createFilenameTemplateSetting = (
  item: typeof storedThumbnailFilenameTemplate,
) => ({
  getValue: async () =>
    (await item.getValue()) ??
    (await legacyFilenameTemplateSetting.getValue()) ??
    DEFAULT_FILENAME_TEMPLATE,
  setValue: (value: string) => item.setValue(value),
});

export const thumbnailFilenameTemplateSetting = createFilenameTemplateSetting(
  storedThumbnailFilenameTemplate,
);

export const screenshotFilenameTemplateSetting = createFilenameTemplateSetting(
  storedScreenshotFilenameTemplate,
);
