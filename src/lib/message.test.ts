import { describe, expect, it, vi } from 'vitest';
import { createMessageHandler } from './message';

const sender = {} as chrome.runtime.MessageSender;

describe('createMessageHandler', () => {
  it('dispatches synchronous messages and responds immediately', () => {
    const handler = createMessageHandler({
      sum: (
        _sender: chrome.runtime.MessageSender,
        left: number,
        right: number,
      ) => left + right,
    });
    const sendResponse = vi.fn<(response: number) => void>();

    const staysOpen = handler(
      { type: 'sum', payload: [2, 3] },
      sender,
      sendResponse,
    );

    expect(staysOpen).toBe(false);
    expect(sendResponse).toHaveBeenCalledWith(5);
  });

  it('keeps the Chrome message channel open for asynchronous responses', async () => {
    const handler = createMessageHandler({
      greeting: async (_sender: chrome.runtime.MessageSender, name: string) =>
        `Hello, ${name}`,
    });
    const sendResponse = vi.fn<(response: string) => void>();

    const staysOpen = handler(
      { type: 'greeting', payload: ['Steam'] },
      sender,
      sendResponse,
    );
    await vi.waitFor(() =>
      expect(sendResponse).toHaveBeenCalledWith('Hello, Steam'),
    );

    expect(staysOpen).toBe(true);
  });

  it('recognizes only registered message types', () => {
    const handler = createMessageHandler({ ping: () => 'pong' });

    expect(handler.isMessage({ type: 'ping', payload: [] })).toBe(true);
    expect(handler.isMessage({ type: 'unknown', payload: [] })).toBe(false);
    expect(handler.isMessage(null)).toBeFalsy();
  });
});
