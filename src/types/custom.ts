export {};
declare global {
  interface GiftItem {
    id: string;
    link: string;
    receivedDate?: Date;
    title: string;
    container: HTMLElement;
    contentBox: HTMLElement;
  }
}
