import { sendBackgroundMessage } from './send-message';
import { fetchBypassUrlList, FetchBypassUrl } from '../constants';

const urlPattern = new RegExp(
  `^(${fetchBypassUrlList.map((url) => url.replace(/\./g, '\\.')).join('|')})(.*)$`,
);

type BackgroundMessageSender = typeof sendBackgroundMessage;

export const createCustomFetch =
  (
    nativeFetch: typeof window.fetch,
    sendMessage: BackgroundMessageSender,
  ): typeof window.fetch =>
  async (input, init) => {
    const req = new Request(input, init);

    if (req.method.toUpperCase() === 'GET') {
      const match = req.url.match(urlPattern) || [];
      const [, baseUrl = '', extraUrl = ''] = match;
      if (baseUrl) {
        return sendMessage(
          'fetch-bypass',
          baseUrl as FetchBypassUrl,
          extraUrl,
        ).then((res) => {
          if (res) {
            const { body, headers, status, statusText } = res;
            const r = new Response(stringToBuffer(atob(body)), {
              headers: createHeaders(headers),
              status,
              statusText,
            });
            return r;
          }
          return nativeFetch(req);
        });
      }
    }
    return nativeFetch(req);
  };

export const fetch = createCustomFetch(window.fetch, sendBackgroundMessage);

const createHeaders = (headerRecord: Record<string, string | string[]>) => {
  const acc = new Headers();
  Object.entries(headerRecord).forEach(([key, values]) => {
    (Array.isArray(values) ? values : [values]).forEach((value) => {
      acc.append(key, value);
    });
  });
  return acc;
};

const stringToBuffer = (str: string) => {
  return new Uint8Array([...str].map((c) => c.charCodeAt(0))).buffer;
};
