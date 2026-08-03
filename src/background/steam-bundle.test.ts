import { describe, expect, it, vi } from 'vitest';
import {
  extractSteamBundleItems,
  fetchSteamBundle,
  MAX_STEAM_BUNDLE_HTML_BYTES,
  resolveSteamBundleUrl,
} from './steam-bundle';

const bundleUrl = 'https://store.steampowered.com/bundle/46115/_/';
const bundleData = {
  m_rgItems: [
    { m_nPackageID: 475059, m_rgIncludedAppIDs: [485610] },
    { m_nPackageID: 203015, m_rgIncludedAppIDs: [703940] },
  ],
};
const encodedBundleData = JSON.stringify(bundleData).replaceAll('"', '&quot;');
const bundleHtml = `
  <div data-ds-bundle-data="${encodedBundleData}"></div>
  <div class="bundle_package_item">
    <div data-ds-appid="485610">
      <div class="tab_item_name">サッカーオンライン：ボール3D</div>
    </div>
  </div>
  <div class="bundle_package_item">
    <div data-ds-appid="703940">
      <div class="tab_item_name">Ball 2D: Soccer Online</div>
    </div>
  </div>
`;

describe('Steam bundle discovery', () => {
  it('extracts ordered app IDs, names, and canonical store URLs', () => {
    expect(extractSteamBundleItems(bundleHtml)).toEqual([
      {
        appId: '485610',
        title: 'サッカーオンライン：ボール3D',
        storeUrl: 'https://store.steampowered.com/app/485610/',
      },
      {
        appId: '703940',
        title: 'Ball 2D: Soccer Online',
        storeUrl: 'https://store.steampowered.com/app/703940/',
      },
    ]);
  });

  it('deduplicates app IDs and labels multi-app package entries', () => {
    const html = bundleHtml
      .replace(
        JSON.stringify(bundleData).replaceAll('"', '&quot;'),
        JSON.stringify({
          m_rgItems: [
            { m_rgIncludedAppIDs: [10, 80] },
            { m_rgIncludedAppIDs: [80] },
          ],
        }).replaceAll('"', '&quot;'),
      )
      .replace('data-ds-appid="485610"', 'data-ds-appid="10,80"')
      .replace('サッカーオンライン：ボール3D', 'Valve Package');

    expect(extractSteamBundleItems(html)).toEqual([
      {
        appId: '10',
        title: 'Valve Package (10)',
        storeUrl: 'https://store.steampowered.com/app/10/',
      },
      {
        appId: '80',
        title: 'Valve Package (80)',
        storeUrl: 'https://store.steampowered.com/app/80/',
      },
    ]);
  });

  it('fetches a validated bundle page', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(bundleHtml, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    );

    await expect(
      fetchSteamBundle({ bundleId: '46115', storeUrl: bundleUrl }, fetcher),
    ).resolves.toMatchObject({ ok: true });
    expect(fetcher).toHaveBeenCalledWith(bundleUrl, {
      credentials: 'include',
      redirect: 'error',
    });
  });

  it.each([
    ['https://example.com/bundle/46115/', '46115'],
    ['http://store.steampowered.com/bundle/46115/', '46115'],
    ['https://store.steampowered.com/bundle/620/', '46115'],
  ])('rejects an unrelated bundle URL: %s', (storeUrl, bundleId) => {
    expect(resolveSteamBundleUrl(bundleId, storeUrl)).toBeNull();
  });

  it('rejects an oversized response before parsing it', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(bundleHtml, {
        headers: {
          'content-length': String(MAX_STEAM_BUNDLE_HTML_BYTES + 1),
          'content-type': 'text/html',
        },
      }),
    );

    await expect(
      fetchSteamBundle({ bundleId: '46115', storeUrl: bundleUrl }, fetcher),
    ).resolves.toEqual({ ok: false, error: 'response-too-large' });
  });
});
