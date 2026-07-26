import { memo } from 'react';

interface ButtonProps {
  disabled?: boolean;
  text: string;
  onClick: () => void;
  variant?: 'community' | 'store';
}

export const SteamButton = memo(
  ({ text, onClick, disabled, variant = 'community' }: ButtonProps) => (
    <a
      href="#"
      style={{ marginBottom: '8px' }}
      className={[
        variant === 'store'
          ? 'btnv6_blue_hoverfade'
          : 'btn_darkblue_white_innerfade',
        'btn_medium',
        disabled ? 'btn_disabled' : '',
      ].join(' ')}
      aria-disabled={disabled || undefined}
      onClick={(event) => {
        event.preventDefault();
        if (!disabled) onClick();
      }}
    >
      <span>{text}</span>
    </a>
  ),
);
