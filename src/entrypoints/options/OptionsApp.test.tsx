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
  getValue: vi.fn<() => Promise<string>>(),
  setValue: vi.fn<(value: string) => Promise<void>>(),
}));

vi.mock('../../lib/settings', () => ({
  filenameTemplateSetting: settingsMocks,
}));

const { getValue, setValue } = settingsMocks;

beforeEach(() => {
  getValue.mockReset().mockResolvedValue('{game}');
  setValue.mockReset().mockResolvedValue();
});

afterEach(cleanup);

describe('OptionsApp', () => {
  it('loads, previews, and saves a filename template', async () => {
    render(<OptionsApp />);
    const input = await screen.findByLabelText('ファイル名テンプレート');

    fireEvent.change(input, { target: { value: '{date}_{game}_{appId}' } });

    expect(screen.getByText(/2026-07-26_Staffer Retro/)).toHaveTextContent(
      '2026-07-26_Staffer Retro 超能力推理クエスト_3837350.jpg',
    );
    fireEvent.click(screen.getByRole('button', { name: '設定を保存' }));

    await waitFor(() =>
      expect(setValue).toHaveBeenCalledWith('{date}_{game}_{appId}'),
    );
    expect(await screen.findByText(/保存しました/)).toBeInTheDocument();
  });

  it('restores the backward-compatible default', async () => {
    getValue.mockResolvedValue('{date}_{game}');
    render(<OptionsApp />);
    const input = await screen.findByLabelText('ファイル名テンプレート');

    fireEvent.click(screen.getByRole('button', { name: '初期値に戻す' }));

    expect(input).toHaveValue('{game}');
  });
});
