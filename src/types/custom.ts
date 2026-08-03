export {};
declare global {
  interface GiftStoreItem {
    id: string;
    type: 'app' | 'bundle' | 'sub';
    url: string;
  }

  interface GiftItem {
    id: string;
    receivedDate?: Date;
    storeItem: GiftStoreItem;
    title: string;
    container: HTMLElement;
    contentBox: HTMLElement;
  }
}
