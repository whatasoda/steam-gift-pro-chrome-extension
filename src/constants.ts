export const SEARCH_URL = 'https://store.steampowered.com/search/results/';

export const STEAM_HEADER_CDN_URL =
  'https://cdn.akamai.steamstatic.com/steam/apps/';

export const STEAM_STORE_IMAGE_HOSTS = [
  'shared.akamai.steamstatic.com',
  'shared.fastly.steamstatic.com',
] as const;

export const STEAM_SCREENSHOT_IMAGE_PERMISSIONS = [
  'https://*.steamstatic.com/*',
  'https://steamcommunity.com/*',
] as const;
