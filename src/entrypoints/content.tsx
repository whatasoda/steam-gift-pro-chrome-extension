import { createRoot } from 'react-dom/client';
import { Router } from '../content/router';

export default defineContentScript({
  matches: [
    'https://steamcommunity.com/*',
    'https://store.steampowered.com/app/*',
  ],
  main() {
    const container = document.createElement('div');
    document.body.appendChild(container);
    createRoot(container).render(<Router />);
  },
});
