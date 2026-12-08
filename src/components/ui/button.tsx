import type { ButtonHTMLAttributes } from 'react';
import s from './button.module.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';
  size?: 'normal' | 'small';
  block?: boolean;
};

export function Button({ variant = 'primary', size = 'normal', block, className, type = 'button', ...rest }: Props) {
  const cls = [s.btn, s[variant], size === 'small' && s.small, block && s.block, className].filter(Boolean).join(' ');
  return <button type={type} className={cls} {...rest} />;
}

export const buttonClass = (variant: Props['variant'] = 'primary', size: Props['size'] = 'normal') =>
  [s.btn, s[variant ?? 'primary'], size === 'small' && s.small].filter(Boolean).join(' ');
