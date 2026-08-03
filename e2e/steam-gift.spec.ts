import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import {
  BUNDLE_INVENTORY_URL,
  EMPTY_INVENTORY_URL,
  expect,
  FULL_AVATAR_URL,
  giftMarkup,
  headerBytes,
  INVENTORY_URL,
  NON_INVENTORY_URL,
  STORE_URL,
  test,
} from './extension.fixture';

const storeButton = { name: 'ストアページ' } as const;
const downloadButton = { name: 'サムネイル' } as const;
const screenshotButton = { name: 'スクリーンショット' } as const;
const thumbnailSelector = '#pending_gift_iteminfo_303580216504423909_item_icon';

test('injects one set of gift controls into an existing Steam inventory card', async ({
  page,
}) => {
  await page.goto(INVENTORY_URL);

  await expect(page.getByRole('link', storeButton)).toHaveCount(1);
  await expect(page.getByRole('link', downloadButton)).toHaveCount(1);
  await expect(page.getByRole('link', screenshotButton)).toHaveCount(1);
});

test('injects screenshot and thumbnail selection controls for a bundle gift', async ({
  page,
}) => {
  await page.goto(BUNDLE_INVENTORY_URL);

  await expect(page.getByRole('link', storeButton)).toHaveCount(1);
  await expect(page.getByRole('link', screenshotButton)).toHaveCount(1);
  await expect(page.getByRole('link', downloadButton)).toHaveCount(1);
});

test('downloads one selected bundle header as a JPEG', async ({ page }) => {
  await page.goto(BUNDLE_INVENTORY_URL);
  await page.getByRole('link', downloadButton).click();
  await page
    .getByRole('checkbox', { name: 'Ball 2D: Soccer Online' })
    .uncheck();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: '1件を保存' }).click();
  const download = await downloadPromise;
  const downloadedPath = await download.path();

  expect(download.suggestedFilename()).toBe('サッカーオンライン：ボール3D.jpg');
  if (!downloadedPath) throw new Error('The browser did not save the download');
  expect(await readFile(downloadedPath)).toEqual(headerBytes);
});

test('downloads multiple selected bundle headers in one ZIP', async ({
  page,
}) => {
  await page.goto(BUNDLE_INVENTORY_URL);
  await page.getByRole('link', downloadButton).click();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: '2件をZIPで保存' }).click();
  const download = await downloadPromise;
  const downloadedPath = await download.path();

  expect(download.suggestedFilename()).toBe('マルチプレイヤー.zip');
  if (!downloadedPath) throw new Error('The browser did not save the download');
  const files = unzipSync(await readFile(downloadedPath));
  expect(Object.keys(files).sort()).toEqual(
    ['Ball 2D_ Soccer Online.jpg', 'サッカーオンライン：ボール3D.jpg'].sort(),
  );
  expect(files['Ball 2D_ Soccer Online.jpg']).toEqual(headerBytes);
  expect(files['サッカーオンライン：ボール3D.jpg']).toEqual(headerBytes);
});

test('downloads a screenshot of a bundle gift card', async ({ page }) => {
  await page.goto(BUNDLE_INVENTORY_URL);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', screenshotButton).click();
  const download = await downloadPromise;
  const downloadedPath = await download.path();

  expect(download.suggestedFilename()).toBe('マルチプレイヤー.png');
  if (!downloadedPath) throw new Error('The browser did not save the download');
  const png = await readFile(downloadedPath);
  expect(png.subarray(0, 8)).toEqual(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  );
});

test('injects gift controls when Steam renders the inventory card later', async ({
  page,
}) => {
  await page.goto(EMPTY_INVENTORY_URL);
  await expect(page.getByRole('link', storeButton)).toHaveCount(0);

  await page.locator('#inventory').evaluate((inventory, markup) => {
    inventory.insertAdjacentHTML('beforeend', markup);
  }, giftMarkup);

  await expect(page.getByRole('link', storeButton)).toHaveCount(1);
  await expect(page.getByRole('link', downloadButton)).toHaveCount(1);
  await expect(page.getByRole('link', screenshotButton)).toHaveCount(1);
});

test('opens the expected Steam store page from the injected control', async ({
  context,
  page,
}) => {
  await page.goto(INVENTORY_URL);

  const popupPromise = context.waitForEvent('page');
  await page.getByRole('link', storeButton).click();
  const popup = await popupPromise;

  await expect(popup).toHaveURL(STORE_URL);
});

test('opens the expected Steam store page from the original thumbnail', async ({
  context,
  page,
}) => {
  await page.goto(INVENTORY_URL);

  const popupPromise = context.waitForEvent('page');
  await page.locator(thumbnailSelector).click();
  const popup = await popupPromise;

  await expect(popup).toHaveURL(STORE_URL);
});

test('discovers and downloads the exact store header when the legacy URL is 404', async ({
  page,
}) => {
  await page.goto(INVENTORY_URL);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', downloadButton).click();
  const download = await downloadPromise;
  const downloadedPath = await download.path();

  expect(download.suggestedFilename()).toBe('Portal 2.jpg');
  expect(await download.failure()).toBeNull();
  if (!downloadedPath) throw new Error('The browser did not save the download');
  expect(await readFile(downloadedPath)).toEqual(headerBytes);
});

test('adds a year to the visible gift received date', async ({ page }) => {
  await page.goto(INVENTORY_URL);

  await expect(page.locator('.gift_controls > p:first-child')).toHaveText(
    /\d{4}年7月26日にinkaから提供/,
  );
});

test('downloads a Retina PNG screenshot of the gift card', async ({
  context,
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.goto(INVENTORY_URL);
  await expect.poll(() => page.evaluate(() => devicePixelRatio)).toBe(2);
  const stylesheetIsProtected = await page.evaluate(() => {
    const link = document.querySelector<HTMLLinkElement>(
      '[data-testid="cross-origin-stylesheet"]',
    );
    if (!link?.sheet) return false;
    try {
      void link.sheet.cssRules;
      return false;
    } catch {
      return true;
    }
  });
  expect(stylesheetIsProtected).toBe(true);
  const card = page.locator('[data-testid="gift-card"]');
  const cardBox = await card.boundingBox();
  if (!cardBox) throw new Error('The gift card is not visible');

  const downloadPromise = page.waitForEvent('download');
  const fullAvatarRequest = context.waitForEvent(
    'request',
    (request) => request.url() === FULL_AVATAR_URL,
  );
  await page.getByRole('link', screenshotButton).click();
  const [download] = await Promise.all([downloadPromise, fullAvatarRequest]);
  const downloadedPath = await download.path();

  expect(download.suggestedFilename()).toBe('Portal 2.png');
  expect(await download.failure()).toBeNull();
  if (!downloadedPath) throw new Error('The browser did not save the download');
  const png = await readFile(downloadedPath);
  expect(png.subarray(0, 8)).toEqual(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  );
  expect(png.readUInt32BE(16)).toBe(Math.round(cardBox.width * 2));
  expect(png.readUInt32BE(20)).toBeLessThan(Math.round(cardBox.height * 2));
  expect(consoleErrors).not.toContainEqual(
    expect.stringContaining('Error inlining remote css file'),
  );
  expect(consoleErrors).not.toContainEqual(
    expect.stringContaining('blocked by CORS policy'),
  );
  await expect(page.locator('.gift_status')).toBeVisible();
  await expect(page.getByText('ギフトを受け取る')).toBeVisible();
  await expect(page.getByText('ギフトを辞退')).toBeVisible();
});

test('does not inject a thumbnail control on a Steam store page', async ({
  page,
}) => {
  await page.goto(STORE_URL);
  await expect(page.getByRole('link', downloadButton)).toHaveCount(0);
});

test('uses separate filename templates saved in the options page', async ({
  extensionId,
  page,
}) => {
  await page.goto(`chrome-extension://${extensionId}/options.html`);
  await page
    .getByRole('textbox', {
      name: 'サムネイルのファイル名テンプレート',
      exact: true,
    })
    .fill('{date}_thumb_{game}_{appId}');
  await page
    .getByRole('textbox', {
      name: 'スクリーンショットのファイル名テンプレート',
      exact: true,
    })
    .fill('{date}_shot_{game}_{appId}');
  await page.getByRole('button', { name: '設定を保存' }).click();
  await expect(page.getByText(/保存しました/)).toBeVisible();

  await page.goto(INVENTORY_URL);
  const receivedDate = await page
    .locator('.gift_controls > p:first-child')
    .textContent();
  const year = receivedDate?.match(/(\d{4})年/)?.[1];
  if (!year) throw new Error('The inferred received year is missing');
  const thumbnailDownloadPromise = page.waitForEvent('download');
  await page.getByRole('link', downloadButton).click();
  const thumbnailDownload = await thumbnailDownloadPromise;

  expect(thumbnailDownload.suggestedFilename()).toBe(
    `${year}-07-26_thumb_Portal 2_620.jpg`,
  );

  const screenshotDownloadPromise = page.waitForEvent('download');
  await page.getByRole('link', screenshotButton).click();
  const screenshotDownload = await screenshotDownloadPromise;
  expect(screenshotDownload.suggestedFilename()).toBe(
    `${year}-07-26_shot_Portal 2_620.png`,
  );
});

test('does not inject gift controls outside a Steam inventory route', async ({
  page,
}) => {
  await page.goto(NON_INVENTORY_URL);

  await expect(page.getByRole('link', storeButton)).toHaveCount(0);
  await expect(page.getByRole('link', downloadButton)).toHaveCount(0);
  await expect(page.getByRole('link', screenshotButton)).toHaveCount(0);
});
