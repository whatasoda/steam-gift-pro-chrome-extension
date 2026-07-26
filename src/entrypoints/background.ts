import { fetchSteamHeader } from '../background/steam-header';
import { onMessage } from '../lib/messaging';

export default defineBackground({
  type: 'module',
  main() {
    onMessage('getSteamHeader', ({ data }) => {
      return fetchSteamHeader(data);
    });
  },
});
