import { memo } from 'react';

interface ButtonProps {
  disabled?: boolean;
  text: string;
  onClick: () => void;
}

export const SteamButton = memo(({ text, onClick, disabled }: ButtonProps) => (
  <a
    href="#"
    style={{ marginBottom: '8px' }}
    className={[
      'btn_darkblue_white_innerfade',
      'btn_medium',
      disabled ? 'btn_disabled' : '',
    ].join(' ')}
    onClick={(event) => (event.preventDefault(), onClick())}
  >
    <span>{text}</span>
  </a>
));
