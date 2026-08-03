import { chromium, test as base, type BrowserContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';

export const INVENTORY_URL =
  'https://steamcommunity.com/profiles/76561198000000000/inventory/';
export const EMPTY_INVENTORY_URL = `${INVENTORY_URL}?fixture=empty`;
export const BUNDLE_INVENTORY_URL = `${INVENTORY_URL}?fixture=bundle`;
export const NON_INVENTORY_URL =
  'https://steamcommunity.com/profiles/76561198000000000/games/';
export const STORE_URL = 'https://store.steampowered.com/app/620/Portal_2/';
export const BUNDLE_STORE_URL =
  'https://store.steampowered.com/bundle/46115/_/';
export const HEADER_URL =
  'https://cdn.akamai.steamstatic.com/steam/apps/620/header.jpg';
export const GIFT_IMAGE_URL =
  'https://community.fastly.steamstatic.com/economy/image/test_asset/330x192?allow_animated=1';
export const AVATAR_URL =
  'https://avatars.fastly.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7.jpg';
export const FULL_AVATAR_URL =
  'https://avatars.fastly.steamstatic.com/bce9bd4903df8ccb58b9ddadf206a74cbb6d7ad7_full.jpg';
export const REMOTE_CSS_URL =
  'https://community.fastly.steamstatic.com/public/css/steam-gift-pro-fixture.css';
export const STORE_HEADER_URL =
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/620/0123456789abcdef0123456789abcdef01234567/header_japanese.jpg?t=1784887839';
export const BUNDLE_HEADER_URLS = {
  '485610':
    'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/485610/ac1d3713bce526b8b6a14739e81c3c5a57ed67bb/header_japanese.jpg?t=1780304174',
  '703940':
    'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/703940/header.jpg?t=1769331511',
} as const;

const extensionPath = resolve('.output/chrome-mv3');
const fixtureDirectory = resolve('e2e/fixtures');

export const inventoryShell = readFileSync(
  resolve(fixtureDirectory, 'inventory.html'),
  'utf8',
);
const giftTemplate = readFileSync(
  resolve(fixtureDirectory, 'gift.html'),
  'utf8',
);
const storeTemplate = readFileSync(
  resolve(fixtureDirectory, 'store.html'),
  'utf8',
);
const bundleTemplate = readFileSync(
  resolve(fixtureDirectory, 'bundle.html'),
  'utf8',
);
const giftId = '303580216504423909';
const giftData = {
  id: giftId,
  name: 'Portal 2',
  actions: [{ name: 'View in store', link: STORE_URL }],
};
export const giftMarkup = giftTemplate
  .replace('<!-- TITLE -->', giftData.name)
  .replace('<!-- THUMBNAIL_URL -->', GIFT_IMAGE_URL)
  .replace('<!-- AVATAR_URL -->', AVATAR_URL)
  .replace('<!-- ITEM_DETAILS -->', '')
  .replace(
    '<!-- BUILD_HOVER -->',
    `<script>BuildHover('pending_gift_iteminfo_${giftId}', ${JSON.stringify(giftData)}, UserYou);</script>`,
  );
const bundleGiftId = '483724925492901964';
const bundleGiftData = {
  id: bundleGiftId,
  name: 'マルチプレイヤー',
  actions: [{ name: 'ストアで表示', link: BUNDLE_STORE_URL }],
};
export const bundleGiftMarkup = giftTemplate
  .replaceAll(giftId, bundleGiftId)
  .replace('<!-- TITLE -->', bundleGiftData.name)
  .replace('<!-- THUMBNAIL_URL -->', GIFT_IMAGE_URL)
  .replace('<!-- AVATAR_URL -->', AVATAR_URL)
  .replace(
    '<!-- ITEM_DETAILS -->',
    `<p>パッケージ内容：</p><ul><li>Ball 2D: Soccer Online</li><li>サッカーオンライン：ボール3D</li></ul>`,
  )
  .replace(
    '<!-- BUILD_HOVER -->',
    `<script>BuildHover('pending_gift_iteminfo_${bundleGiftId}', ${JSON.stringify(bundleGiftData)}, UserYou);</script>`,
  );
export const headerBytes = Buffer.from(
  readFileSync(resolve(fixtureDirectory, 'header.jpg.base64'), 'utf8').trim(),
  'base64',
);
const storeDocument = (headerUrl: string) =>
  storeTemplate.replace('<!-- STORE_HEADER_URL -->', headerUrl);
const bundleData = JSON.stringify({
  m_rgItems: [
    { m_nPackageID: 475059, m_rgIncludedAppIDs: [485610] },
    { m_nPackageID: 203015, m_rgIncludedAppIDs: [703940] },
  ],
}).replaceAll('"', '&quot;');
const bundleDocument = bundleTemplate.replace(
  '<!-- BUNDLE_DATA -->',
  bundleData,
);

const inventoryDocument = (markup: string) =>
  inventoryShell.replace('<!-- GIFTS -->', markup);

const installNetworkFixtures = async (context: BrowserContext) => {
  await context.route('https://steamcommunity.com/**', async (route) => {
    const url = new URL(route.request().url());
    const isInventory = url.pathname.endsWith('/inventory/');
    const fixture = url.searchParams.get('fixture');
    const markup =
      !isInventory || fixture === 'empty'
        ? ''
        : fixture === 'bundle'
          ? bundleGiftMarkup
          : giftMarkup;

    await route.fulfill({
      body: inventoryDocument(markup),
      contentType: 'text/html',
      status: 200,
    });
  });
  await context.route(HEADER_URL, async (route) => {
    await route.fulfill({
      body: 'legacy header missing',
      contentType: 'text/plain',
      status: 404,
    });
  });
  await context.route(GIFT_IMAGE_URL, async (route) => {
    await route.fulfill({
      body: headerBytes,
      contentType: 'image/jpeg',
      status: 200,
    });
  });
  await context.route(AVATAR_URL, async (route) => {
    await route.fulfill({
      body: headerBytes,
      contentType: 'image/jpeg',
      status: 200,
    });
  });
  await context.route(FULL_AVATAR_URL, async (route) => {
    await route.fulfill({
      body: headerBytes,
      contentType: 'image/jpeg',
      status: 200,
    });
  });
  await context.route(REMOTE_CSS_URL, async (route) => {
    await route.fulfill({
      body: '.pending_gift { border: 1px solid rgb(60, 108, 150); }',
      contentType: 'text/css',
      status: 200,
    });
  });
  await context.route(STORE_HEADER_URL, async (route) => {
    await route.fulfill({
      body: headerBytes,
      contentType: 'image/jpeg',
      status: 200,
    });
  });
  for (const headerUrl of Object.values(BUNDLE_HEADER_URLS)) {
    await context.route(headerUrl, async (route) => {
      await route.fulfill({
        body: headerBytes,
        contentType: 'image/jpeg',
        status: 200,
      });
    });
  }
  await context.route('https://store.steampowered.com/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/bundle/46115/')) {
      await route.fulfill({
        body: bundleDocument,
        contentType: 'text/html',
        status: 200,
      });
      return;
    }
    const appId = url.pathname.match(/^\/app\/(\d+)/)?.[1];
    const headerUrl =
      appId && appId in BUNDLE_HEADER_URLS
        ? BUNDLE_HEADER_URLS[appId as keyof typeof BUNDLE_HEADER_URLS]
        : STORE_HEADER_URL;
    await route.fulfill({
      body: storeDocument(headerUrl),
      contentType: 'text/html',
      status: 200,
    });
  });
};

export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
}>({
  context: async ({ browserName: _browserName }, use, testInfo) => {
    await access(resolve(extensionPath, 'manifest.json'));

    const context = await chromium.launchPersistentContext(
      testInfo.outputPath('user-data'),
      {
        channel: 'chromium',
        deviceScaleFactor: 2,
        headless: testInfo.project.use.headless,
        serviceWorkers: 'allow',
        args: [
          `--disable-extensions-except=${extensionPath}`,
          `--load-extension=${extensionPath}`,
        ],
      },
    );

    if (context.serviceWorkers().length === 0) {
      await context.waitForEvent('serviceworker');
    }
    await installNetworkFixtures(context);

    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).hostname);
  },
});

export const expect = test.expect;
