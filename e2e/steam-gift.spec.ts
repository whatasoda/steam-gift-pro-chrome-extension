import { readFile } from 'node:fs/promises';
import {
  EMPTY_INVENTORY_URL,
  expect,
  giftMarkup,
  headerBytes,
  INVENTORY_URL,
  NON_INVENTORY_URL,
  STORE_HEADER_URL,
  STORE_URL,
  test,
} from './extension.fixture';

const storeButton = { name: 'ストアページ' } as const;
const downloadButton = { name: 'サムネ保存' } as const;
const thumbnailSelector = '#pending_gift_iteminfo_123_item_icon';

test('injects one set of gift controls into an existing Steam inventory card', async ({
  page,
}) => {
  await page.goto(INVENTORY_URL);

  await expect(page.getByRole('link', storeButton)).toHaveCount(1);
  await expect(page.getByRole('link', downloadButton)).toHaveCount(1);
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

test('downloads the exact Steam header bytes with the gift title', async ({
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

  await expect(page.locator('.pending_gifts_header span')).toHaveText(
    /\d{4}年7月26日に受け取ったギフト/,
  );
});

test('downloads the exact localized header from a Steam store page', async ({
  page,
}) => {
  await page.goto(STORE_URL);
  await expect(page.locator('.game_header_image_full')).toHaveAttribute(
    'src',
    STORE_HEADER_URL,
  );

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', downloadButton).click();
  const download = await downloadPromise;
  const downloadedPath = await download.path();

  expect(download.suggestedFilename()).toBe('Portal 2.jpg');
  expect(await download.failure()).toBeNull();
  if (!downloadedPath) throw new Error('The browser did not save the download');
  expect(await readFile(downloadedPath)).toEqual(headerBytes);
});

test('uses the filename template saved in the options page', async ({
  extensionId,
  page,
}) => {
  await page.goto(`chrome-extension://${extensionId}/options.html`);
  await page.getByLabel('ファイル名テンプレート').fill('{date}_{game}_{appId}');
  await page.getByRole('button', { name: '設定を保存' }).click();
  await expect(page.getByText(/保存しました/)).toBeVisible();

  await page.goto(STORE_URL);
  const today = await page.evaluate(() => {
    const date = new Date();
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
  });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', downloadButton).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe(`${today}_Portal 2_620.jpg`);
});

test('does not inject gift controls outside a Steam inventory route', async ({
  page,
}) => {
  await page.goto(NON_INVENTORY_URL);

  await expect(page.getByRole('link', storeButton)).toHaveCount(0);
  await expect(page.getByRole('link', downloadButton)).toHaveCount(0);
});
