import { chromium, test as base, type BrowserContext } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';

export const INVENTORY_URL =
  'https://steamcommunity.com/profiles/76561198000000000/inventory/';
export const EMPTY_INVENTORY_URL = `${INVENTORY_URL}?fixture=empty`;
export const NON_INVENTORY_URL =
  'https://steamcommunity.com/profiles/76561198000000000/games/';
export const STORE_URL = 'https://store.steampowered.com/app/620/Portal_2/';
export const HEADER_URL =
  'https://cdn.akamai.steamstatic.com/steam/apps/620/header.jpg';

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
const giftData = {
  id: '123',
  name: 'Portal 2',
  actions: [{ name: 'View in store', link: STORE_URL }],
};
export const giftMarkup = giftTemplate.replace(
  '<!-- BUILD_HOVER -->',
  `<script>BuildHover('pending_gift_iteminfo_123', ${JSON.stringify(giftData)}, UserYou);</script>`,
);
export const headerBytes = Buffer.from(
  readFileSync(resolve(fixtureDirectory, 'header.jpg.base64'), 'utf8').trim(),
  'base64',
);

const inventoryDocument = (includeGift: boolean) =>
  inventoryShell.replace('<!-- GIFTS -->', includeGift ? giftMarkup : '');

const installNetworkFixtures = async (context: BrowserContext) => {
  await context.route('https://steamcommunity.com/**', async (route) => {
    const url = new URL(route.request().url());
    const isInventory = url.pathname.endsWith('/inventory/');
    const includeGift = isInventory && !url.searchParams.has('fixture');

    await route.fulfill({
      body: inventoryDocument(includeGift),
      contentType: 'text/html',
      status: 200,
    });
  });
  await context.route(HEADER_URL, async (route) => {
    await route.fulfill({
      body: headerBytes,
      contentType: 'image/jpeg',
      status: 200,
    });
  });
  await context.route('https://store.steampowered.com/**', async (route) => {
    await route.fulfill({
      body: '<!doctype html><title>Steam Store Fixture</title>',
      contentType: 'text/html',
      status: 200,
    });
  });
};

export const test = base.extend<{ context: BrowserContext }>({
  context: async ({ browserName: _browserName }, use, testInfo) => {
    await access(resolve(extensionPath, 'manifest.json'));

    const context = await chromium.launchPersistentContext(
      testInfo.outputPath('user-data'),
      {
        channel: 'chromium',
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
});

export const expect = test.expect;
