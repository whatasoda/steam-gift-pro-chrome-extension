import { defineExtensionMessaging } from '@webext-core/messaging';

export interface SteamHeaderRequest {
  appId: string;
  imageUrl?: string;
}

export type SteamHeaderErrorCode =
  | 'invalid-app-id'
  | 'invalid-image-url'
  | 'request-failed'
  | 'http-error'
  | 'invalid-content-type'
  | 'image-too-large';

export type SteamHeaderResult =
  | {
      ok: true;
      body: string;
      contentType: 'image/jpeg';
    }
  | {
      ok: false;
      error: SteamHeaderErrorCode;
    };

interface ProtocolMap {
  getSteamHeader(request: SteamHeaderRequest): SteamHeaderResult;
}

export const { onMessage, sendMessage } =
  defineExtensionMessaging<ProtocolMap>();
