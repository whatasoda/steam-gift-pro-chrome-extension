import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  createDownloadFilename,
  DEFAULT_FILENAME_TEMPLATE,
  FILENAME_TEMPLATE_TOKENS,
} from '../../lib/filename-template';
import { filenameTemplateSetting } from '../../lib/settings';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export const OptionsApp = () => {
  const [template, setTemplate] = useState(DEFAULT_FILENAME_TEMPLATE);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  useEffect(() => {
    filenameTemplateSetting
      .getValue()
      .then(setTemplate)
      .catch(() => setSaveState('error'));
  }, []);

  const preview = useMemo(
    () =>
      createDownloadFilename(template, {
        appId: '3837350',
        date: new Date(2026, 6, 26),
        game: 'Staffer Retro 超能力推理クエスト',
      }),
    [template],
  );

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaveState('saving');
    try {
      await filenameTemplateSetting.setValue(
        template.trim() || DEFAULT_FILENAME_TEMPLATE,
      );
      setTemplate((current) => current.trim() || DEFAULT_FILENAME_TEMPLATE);
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  return (
    <main className="settings-shell">
      <header className="settings-header">
        <div className="app-mark">SG</div>
        <div>
          <p className="eyebrow">STEAM GIFT PRO</p>
          <h1>画像保存の設定</h1>
          <p className="lead">
            ギフトとSteamストアで保存する画像のファイル名を調整できます。
          </p>
        </div>
      </header>

      <form className="settings-card" onSubmit={save}>
        <label htmlFor="filename-template">ファイル名テンプレート</label>
        <input
          id="filename-template"
          value={template}
          onChange={(event) => {
            setTemplate(event.target.value);
            setSaveState('idle');
          }}
          maxLength={240}
          spellCheck={false}
        />
        <p className="hint">
          拡張子は自動的に.jpgになります。ギフトでは受取日、ストアでは保存日を日付として使います。
        </p>

        <div className="token-list" aria-label="利用できる項目">
          {FILENAME_TEMPLATE_TOKENS.map((token) => (
            <button
              key={token}
              type="button"
              onClick={() => {
                setTemplate((current) => `${current}${token}`);
                setSaveState('idle');
              }}
            >
              {token}
            </button>
          ))}
        </div>

        <section className="preview" aria-live="polite">
          <span>プレビュー</span>
          <code>{preview}</code>
        </section>

        <div className="actions">
          <button
            className="secondary"
            type="button"
            onClick={() => {
              setTemplate(DEFAULT_FILENAME_TEMPLATE);
              setSaveState('idle');
            }}
          >
            初期値に戻す
          </button>
          <button
            className="primary"
            type="submit"
            disabled={saveState === 'saving'}
          >
            {saveState === 'saving' ? '保存中…' : '設定を保存'}
          </button>
        </div>
        <p className={`status ${saveState}`} role="status">
          {saveState === 'saved' &&
            '保存しました。次回の画像保存から反映されます。'}
          {saveState === 'error' &&
            '保存できませんでした。もう一度お試しください。'}
        </p>
      </form>
    </main>
  );
};
