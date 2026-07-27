import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  createDownloadFilename,
  DEFAULT_FILENAME_TEMPLATE,
  FILENAME_TEMPLATE_TOKENS,
} from '../../lib/filename-template';
import {
  screenshotFilenameTemplateSetting,
  thumbnailFilenameTemplateSetting,
} from '../../lib/settings';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export const OptionsApp = () => {
  const [thumbnailTemplate, setThumbnailTemplate] = useState(
    DEFAULT_FILENAME_TEMPLATE,
  );
  const [screenshotTemplate, setScreenshotTemplate] = useState(
    DEFAULT_FILENAME_TEMPLATE,
  );
  const [saveState, setSaveState] = useState<SaveState>('idle');

  useEffect(() => {
    Promise.all([
      thumbnailFilenameTemplateSetting.getValue(),
      screenshotFilenameTemplateSetting.getValue(),
    ])
      .then(([thumbnail, screenshot]) => {
        setThumbnailTemplate(thumbnail);
        setScreenshotTemplate(screenshot);
      })
      .catch(() => setSaveState('error'));
  }, []);

  const previewContext = useMemo(
    () =>
      ({
        appId: '3837350',
        date: new Date(2026, 6, 26),
        game: 'Staffer Retro 超能力推理クエスト',
      }) as const,
    [],
  );
  const thumbnailPreview = createDownloadFilename(
    thumbnailTemplate,
    previewContext,
  );
  const screenshotPreview = createDownloadFilename(
    screenshotTemplate,
    previewContext,
    'png',
  );

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaveState('saving');
    try {
      const normalizedThumbnail =
        thumbnailTemplate.trim() || DEFAULT_FILENAME_TEMPLATE;
      const normalizedScreenshot =
        screenshotTemplate.trim() || DEFAULT_FILENAME_TEMPLATE;
      await Promise.all([
        thumbnailFilenameTemplateSetting.setValue(normalizedThumbnail),
        screenshotFilenameTemplateSetting.setValue(normalizedScreenshot),
      ]);
      setThumbnailTemplate(normalizedThumbnail);
      setScreenshotTemplate(normalizedScreenshot);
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
            ギフトページで保存する画像のファイル名を調整できます。
          </p>
        </div>
      </header>

      <form className="settings-card" onSubmit={save}>
        <TemplateEditor
          id="thumbnail-filename-template"
          label="サムネイルのファイル名テンプレート"
          template={thumbnailTemplate}
          preview={thumbnailPreview}
          onChange={(value) => {
            setThumbnailTemplate(value);
            setSaveState('idle');
          }}
        />
        <TemplateEditor
          id="screenshot-filename-template"
          label="スクリーンショットのファイル名テンプレート"
          template={screenshotTemplate}
          preview={screenshotPreview}
          onChange={(value) => {
            setScreenshotTemplate(value);
            setSaveState('idle');
          }}
        />
        <p className="hint shared-hint">
          サムネイルは.jpg、スクリーンショットは.pngになります。日付にはギフトの受取日を使います。
        </p>

        <div className="actions">
          <button
            className="secondary"
            type="button"
            onClick={() => {
              setThumbnailTemplate(DEFAULT_FILENAME_TEMPLATE);
              setScreenshotTemplate(DEFAULT_FILENAME_TEMPLATE);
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

interface TemplateEditorProps {
  id: string;
  label: string;
  onChange: (value: string) => void;
  preview: string;
  template: string;
}

const TemplateEditor = ({
  id,
  label,
  onChange,
  preview,
  template,
}: TemplateEditorProps) => (
  <section className="template-setting">
    <label htmlFor={id}>{label}</label>
    <input
      id={id}
      value={template}
      onChange={(event) => onChange(event.target.value)}
      maxLength={240}
      spellCheck={false}
    />
    <div className="token-list" aria-label={`${label}で利用できる項目`}>
      {FILENAME_TEMPLATE_TOKENS.map((token) => (
        <button
          key={token}
          type="button"
          aria-label={`${label}に${token}を追加`}
          onClick={() => onChange(`${template}${token}`)}
        >
          {token}
        </button>
      ))}
    </div>
    <div className="preview" aria-live="polite">
      <span>プレビュー</span>
      <code>{preview}</code>
    </div>
  </section>
);
