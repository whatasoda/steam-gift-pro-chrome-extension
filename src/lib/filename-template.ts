export const DEFAULT_FILENAME_TEMPLATE = '{game}';

export const FILENAME_TEMPLATE_TOKENS = [
  '{game}',
  '{date}',
  '{year}',
  '{month}',
  '{day}',
  '{appId}',
] as const;

export interface FilenameContext {
  appId: string;
  date: Date;
  game: string;
}

export const createDownloadFilename = (
  template: string,
  { appId, date, game }: FilenameContext,
  extension: 'jpg' | 'png' | 'zip' = 'jpg',
) => {
  const year = String(date.getFullYear());
  const month = padDatePart(date.getMonth() + 1);
  const day = padDatePart(date.getDate());
  const replacements: Record<string, string> = {
    appId,
    date: `${year}-${month}-${day}`,
    day,
    game,
    month,
    year,
  };
  const formatted = template.replace(
    /\{(game|date|year|month|day|appId)\}/g,
    (_, token: string) => replacements[token],
  );
  const withoutExtension = formatted.replace(/\.(?:jpe?g|png)$/i, '');

  return `${sanitizeFilename(withoutExtension)}.${extension}`;
};

export const sanitizeFilename = (value: string) => {
  const withoutControlCharacters = Array.from(value, (character) =>
    character.charCodeAt(0) < 32 ? '_' : character,
  ).join('');
  const sanitized = withoutControlCharacters
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim()
    .slice(0, 180);

  return sanitized || 'steam-header';
};

const padDatePart = (value: number) => String(value).padStart(2, '0');
