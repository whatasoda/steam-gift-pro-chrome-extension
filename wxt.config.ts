import { defineConfig } from 'wxt';
import { steamCDNList } from './src/constants';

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
      'A Chrome Extension that enhances Gift Page of Steam, to add anchor link to store page',
    icons: { 128: 'assets/logo.png' },
    host_permissions: steamCDNList.map((url) => `${url}*`),
  },
});
