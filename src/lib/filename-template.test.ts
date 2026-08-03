import { describe, expect, it } from 'vitest';
import {
  createDownloadFilename,
  DEFAULT_FILENAME_TEMPLATE,
} from './filename-template';

const context = {
  appId: '3837350',
  date: new Date(2026, 6, 26),
  game: 'Staffer Retro: 超能力推理クエスト',
};

describe('createDownloadFilename', () => {
  it('preserves the existing game-title default', () => {
    expect(createDownloadFilename(DEFAULT_FILENAME_TEMPLATE, context)).toBe(
      'Staffer Retro_ 超能力推理クエスト.jpg',
    );
  });

  it('expands game, date, date-part, and app ID tokens', () => {
    expect(
      createDownloadFilename(
        '{date}_{game}_{appId}_{year}_{month}_{day}',
        context,
      ),
    ).toBe(
      '2026-07-26_Staffer Retro_ 超能力推理クエスト_3837350_2026_07_26.jpg',
    );
  });

  it('does not append a duplicate extension', () => {
    expect(createDownloadFilename('{game}.jpg', context)).toBe(
      'Staffer Retro_ 超能力推理クエスト.jpg',
    );
  });

  it('uses a PNG extension for screenshots', () => {
    expect(createDownloadFilename('{date}_{game}.jpg', context, 'png')).toBe(
      '2026-07-26_Staffer Retro_ 超能力推理クエスト.png',
    );
  });

  it('uses a ZIP extension for a multi-thumbnail archive', () => {
    expect(createDownloadFilename('{game}', context, 'zip')).toBe(
      'Staffer Retro_ 超能力推理クエスト.zip',
    );
  });

  it('falls back to a safe name for an empty template', () => {
    expect(createDownloadFilename('', context)).toBe('steam-header.jpg');
  });
});
