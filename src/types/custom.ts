export {};
declare global {
  interface GiftItem {
    id: number;
    link: string;
    receivedDate?: Date;
    title: string;
    container: HTMLElement;
    contentBox: HTMLElement;
  }
}
