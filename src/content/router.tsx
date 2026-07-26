import { GiftObserver } from './components/Gift';
import { StoreHeaderObserver } from './components/StoreHeader';

// only pathname + search after https://steamcommunity.com/
const routes = {
  gift: {
    pathname: /^\/(profiles\/\d+|id\/[^/]+)\/inventory\/?$/,
  },
};

export const Router = () => {
  if (
    location.hostname === 'steamcommunity.com' &&
    isGiftInventoryPath(location.pathname)
  ) {
    return <GiftObserver />;
  }

  if (
    location.hostname === 'store.steampowered.com' &&
    isStoreAppPath(location.pathname)
  ) {
    return <StoreHeaderObserver />;
  }

  return null;
};

export const isGiftInventoryPath = (pathname: string) =>
  routes.gift.pathname.test(pathname);

export const isStoreAppPath = (pathname: string) =>
  /^\/app\/\d+(?:\/|$)/.test(pathname);
