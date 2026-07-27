import { fetchSteamHeader } from '../background/steam-header';
import { fetchSteamImage } from '../background/steam-image';
import { onMessage } from '../lib/messaging';

export default defineBackground({
  type: 'module',
  main() {
    onMessage('getSteamHeader', ({ data }) => {
      return fetchSteamHeader(data);
    });
    onMessage('getSteamImage', ({ data }) => {
      return fetchSteamImage(data);
    });
  },
});
