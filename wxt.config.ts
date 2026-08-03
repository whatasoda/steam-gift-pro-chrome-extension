import { defineConfig } from 'wxt';
import {
  STEAM_HEADER_CDN_URL,
  STEAM_SCREENSHOT_IMAGE_PERMISSIONS,
  STEAM_STORE_IMAGE_HOSTS,
} from './src/constants';

const extensionKey = [
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArAaRsTkyGgAicD8Z3nh2',
  'oX0kzAwNpO21vnGQfrcmbbFGvRvHxuEU5F2Su8/ar4FvdTkPxmesomSquyCTr10B',
  'tX19M4IJ58LKWA/V9/kSYBKLS1zXy7RFjAmWRavepQz1kH2soTGW+QXsRMIum4ku',
  'MgeAIkDFtveg4u+Iemrz97/5bhx7SkuxLJLIJqqHI5fAJjhfscg5/YbHj4h3QgBC',
  'shDdMdUDdTfWkKdP4oVRaKgS8/TJuh5fzFZs/0eh45LdGVB+GsVHu29fEQ4zf8rr',
  'ynWoUkY3v/6VxwMyebr2six0bE9hY3CKmowPB1KghRuPGO9GChtxQbiEPgMNcRMk',
  'gQIDAQAB',
].join('');

export default defineConfig({
  manifestVersion: 3,
  modules: ['@wxt-dev/module-react'],
  srcDir: 'src',
  webExt: {
    disabled: true,
  },
  manifest: {
    key: extensionKey,
    name: 'Steam Gift Pro',
    description:
      'Enhances Steam gift pages with image download and screenshot controls',
    icons: { 128: 'assets/logo.png' },
    permissions: ['storage'],
    host_permissions: [
      ...new Set([
        `${STEAM_HEADER_CDN_URL}*`,
        'https://store.steampowered.com/app/*',
        'https://store.steampowered.com/bundle/*',
        ...STEAM_SCREENSHOT_IMAGE_PERMISSIONS,
        ...STEAM_STORE_IMAGE_HOSTS.map((host) => `https://${host}/*`),
      ]),
    ],
  },
});
