import { fetchSteamBundle } from '../background/steam-bundle';
import { fetchSteamHeader } from '../background/steam-header';
import { fetchSteamImage } from '../background/steam-image';
import { onMessage } from '../lib/messaging';

export default defineBackground({
  type: 'module',
  main() {
    onMessage('getSteamBundle', ({ data }) => {
      return fetchSteamBundle(data);
    });
    onMessage('getSteamHeader', ({ data }) => {
      return fetchSteamHeader(data);
    });
    onMessage('getSteamImage', ({ data }) => {
      return fetchSteamImage(data);
    });
  },
});
