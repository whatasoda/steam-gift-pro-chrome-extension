import { GiftObserver } from './components/Gift';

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

  return null;
};

export const isGiftInventoryPath = (pathname: string) =>
  routes.gift.pathname.test(pathname);
