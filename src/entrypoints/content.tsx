import { createRoot } from 'react-dom/client';
import { Router } from '../content/router';
import { createCustomFetch } from '../lib/custom-fetch';
import { sendBackgroundMessage } from '../lib/send-message';

export default defineContentScript({
  matches: ['https://steamcommunity.com/*'],
  main() {
    window.fetch = createCustomFetch(window.fetch, sendBackgroundMessage);

    const container = document.createElement('div');
    document.body.appendChild(container);
    createRoot(container).render(<Router />);
  },
});
