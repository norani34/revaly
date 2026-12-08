import { Link } from 'react-router-dom';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { Magnetic } from './Motion';

/**
 * One palette, few button roles:
 *  accent  – primary action (chartreuse)
 *  ink     – strong secondary (inverts in dark mode)
 *  surface – quiet secondary
 *  soft    – sage tint (secondary feature actions)
 *  danger  – destructive (clay)
 *  ghost / ghostDark – outline
 *  accentDark – primary action on the always-dark lab surfaces
 * Older names are kept as aliases so every call site stays valid.
 */
export type Variant =
  | 'accent'
  | 'ink'
  | 'surface'
  | 'soft'
  | 'danger'
  | 'ghost'
  | 'ghostDark'
  | 'accentDark'
  | 'lime'
  | 'paper'
  | 'sun'
  | 'cobalt'
  | 'coral'
  | 'purple'
  | 'limeDark';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const BASE: Record<string, string> = {
  accent: 'bg-accent text-on-accent card press',
  ink: 'bg-ink text-bg card press [--bc:var(--color-ink)] [--ps:var(--color-accent)]',
  surface: 'bg-surface text-ink card press',
  soft: 'bg-sage-soft text-sage-ink card press',
  danger: 'bg-clay-soft text-clay-ink card press [--bc:var(--color-clay)] [--ps:var(--color-clay)]',
  ghost: 'border-[1.5px] border-edge text-ink hover:bg-ink hover:text-bg transition-colors',
  ghostDark: 'border-[1.5px] border-night-line text-night-ink hover:border-accent hover:text-accent transition-colors',
  accentDark: 'bg-accent text-on-accent card press [--bc:var(--color-accent)] [--ps:var(--color-sage)]',
};
const ALIAS: Record<string, string> = { lime: 'accent', paper: 'surface', sun: 'soft', cobalt: 'ink', coral: 'danger', purple: 'soft', limeDark: 'accentDark' };
const cls = (v: Variant) => BASE[ALIAS[v] ?? v];

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-xl',
  md: 'h-11 px-5 text-[0.95rem] gap-2 rounded-xl',
  lg: 'h-13 px-6 text-base gap-2.5 rounded-2xl',
  xl: 'h-15 px-8 text-lg gap-3 rounded-2xl',
};

interface Common {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  iconStart?: IconName;
  magnetic?: boolean;
  className?: string;
  children: ReactNode;
}

function inner(children: ReactNode, icon?: IconName, iconStart?: IconName, size: Size = 'md') {
  const s = size === 'sm' ? 16 : size === 'xl' ? 22 : 18;
  return (
    <>
      {iconStart && <Icon name={iconStart} size={s} />}
      {children !== null && children !== undefined && children !== false && <span>{children}</span>}
      {icon && <Icon name={icon} size={s} />}
    </>
  );
}

export function Button({
  variant = 'accent',
  size = 'md',
  icon,
  iconStart,
  magnetic,
  className = '',
  children,
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  const el = (
    <button
      className={`inline-flex items-center justify-center font-display font-bold whitespace-nowrap select-none disabled:opacity-50 ${cls(variant)} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {inner(children, icon, iconStart, size)}
    </button>
  );
  return magnetic ? <Magnetic>{el}</Magnetic> : el;
}

export function LinkButton({
  to,
  variant = 'accent',
  size = 'md',
  icon,
  iconStart,
  magnetic,
  className = '',
  children,
  ...rest
}: Common & { to: string; 'aria-label'?: string; state?: unknown }) {
  const el = (
    <Link
      to={to}
      className={`inline-flex items-center justify-center font-display font-bold whitespace-nowrap select-none ${cls(variant)} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {inner(children, icon, iconStart, size)}
    </Link>
  );
  return magnetic ? <Magnetic>{el}</Magnetic> : el;
}
