import { storage } from 'wxt/utils/storage';
import { DEFAULT_FILENAME_TEMPLATE } from './filename-template';

export const filenameTemplateSetting = storage.defineItem<string>(
  'sync:filenameTemplate',
  { fallback: DEFAULT_FILENAME_TEMPLATE },
);
