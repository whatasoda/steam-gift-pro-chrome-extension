import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OptionsApp } from './OptionsApp';

const settingsMocks = vi.hoisted(() => ({
  screenshot: {
    getValue: vi.fn<() => Promise<string>>(),
    setValue: vi.fn<(value: string) => Promise<void>>(),
  },
  thumbnail: {
    getValue: vi.fn<() => Promise<string>>(),
    setValue: vi.fn<(value: string) => Promise<void>>(),
  },
}));

vi.mock('../../lib/settings', () => ({
  screenshotFilenameTemplateSetting: settingsMocks.screenshot,
  thumbnailFilenameTemplateSetting: settingsMocks.thumbnail,
}));

const screenshotSetting = settingsMocks.screenshot;
const thumbnailSetting = settingsMocks.thumbnail;

beforeEach(() => {
  screenshotSetting.getValue.mockReset().mockResolvedValue('{game}');
  screenshotSetting.setValue.mockReset().mockResolvedValue();
  thumbnailSetting.getValue.mockReset().mockResolvedValue('{game}');
  thumbnailSetting.setValue.mockReset().mockResolvedValue();
});

afterEach(cleanup);

describe('OptionsApp', () => {
  it('loads, previews, and saves separate filename templates', async () => {
    render(<OptionsApp />);
    const thumbnailInput =
      await screen.findByLabelText('サムネイルのファイル名テンプレート');
    const screenshotInput = await screen.findByLabelText(
      'スクリーンショットのファイル名テンプレート',
    );

    fireEvent.change(thumbnailInput, {
      target: { value: '{date}_thumb_{game}_{appId}' },
    });
    fireEvent.change(screenshotInput, {
      target: { value: '{date}_shot_{game}_{appId}' },
    });

    expect(
      screen.getByText(/2026-07-26_thumb_Staffer Retro/),
    ).toHaveTextContent(
      '2026-07-26_thumb_Staffer Retro 超能力推理クエスト_3837350.jpg',
    );
    expect(screen.getByText(/2026-07-26_shot_Staffer Retro/)).toHaveTextContent(
      '2026-07-26_shot_Staffer Retro 超能力推理クエスト_3837350.png',
    );
    fireEvent.click(screen.getByRole('button', { name: '設定を保存' }));

    await waitFor(() =>
      expect(thumbnailSetting.setValue).toHaveBeenCalledWith(
        '{date}_thumb_{game}_{appId}',
      ),
    );
    expect(screenshotSetting.setValue).toHaveBeenCalledWith(
      '{date}_shot_{game}_{appId}',
    );
    expect(await screen.findByText(/保存しました/)).toBeInTheDocument();
  });

  it('restores the backward-compatible default', async () => {
    thumbnailSetting.getValue.mockResolvedValue('{date}_{game}');
    screenshotSetting.getValue.mockResolvedValue('{year}_{game}');
    render(<OptionsApp />);
    const thumbnailInput =
      await screen.findByLabelText('サムネイルのファイル名テンプレート');
    const screenshotInput = await screen.findByLabelText(
      'スクリーンショットのファイル名テンプレート',
    );

    fireEvent.click(screen.getByRole('button', { name: '初期値に戻す' }));

    expect(thumbnailInput).toHaveValue('{game}');
    expect(screenshotInput).toHaveValue('{game}');
  });
});
