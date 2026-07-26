import { handleBackgroundMessage } from '../background/handle-message';

export default defineBackground({
  type: 'module',
  main() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (handleBackgroundMessage.isMessage(message)) {
        return handleBackgroundMessage(message, sender, sendResponse);
      } else {
        sendResponse(void 0);
        return undefined;
      }
    });
  },
});
