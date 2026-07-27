import { defineExtensionMessaging } from '@webext-core/messaging';

export interface SteamHeaderRequest {
  appId: string;
  imageUrl?: string;
  storeUrl?: string;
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

export interface SteamImageRequest {
  url: string;
}

export type SteamImageContentType =
  'image/avif' | 'image/gif' | 'image/jpeg' | 'image/png' | 'image/webp';

export type SteamImageResult =
  | {
      ok: true;
      body: string;
      contentType: SteamImageContentType;
    }
  | {
      ok: false;
      error:
        | 'invalid-image-url'
        | 'request-failed'
        | 'http-error'
        | 'invalid-content-type'
        | 'image-too-large';
    };

interface ProtocolMap {
  getSteamHeader(request: SteamHeaderRequest): SteamHeaderResult;
  getSteamImage(request: SteamImageRequest): SteamImageResult;
}

export const { onMessage, sendMessage } =
  defineExtensionMessaging<ProtocolMap>();
