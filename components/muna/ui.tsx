// components/muna/ui.tsx
// Komponen dasar desain "MUNA Debate" (diadaptasi dari desain Figma).
import Link from 'next/link';
import type { ReactNode } from 'react';

export const P = {
  navy: 'var(--color-navy)',
  primary: 'var(--color-primary)',
  primaryDark: 'var(--color-primary-dark)',
  orange: 'var(--color-orange)',
  white: 'var(--color-white)',
  cobalt: 'var(--color-cobalt)',
  cream: 'var(--color-cream)',
  sand: 'var(--color-sand)',
  ice: 'var(--color-ice)',
  pink: 'var(--color-pink)',
  green: 'var(--color-green)',
  pinkSoft: 'var(--color-pink-soft)',
  grayIcon: 'var(--color-gray-icon)',
  section: 'var(--color-section)',
  peach: 'var(--color-section)',
  yellow: 'var(--color-yellow)',
  ink: 'var(--color-ink)',
  muted: 'var(--color-muted)',
  line: 'var(--color-line)',
};

export const ACCENTS = [P.orange, P.pink, P.green, P.yellow];

export function BrandWord({ href = '/', light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="text-left">
      <span className={`text-[19px] font-black tracking-[-0.035em] ${light ? 'text-white' : 'text-navy'}`}>
        MUNA <span className="text-primary">Debate</span>
      </span>
    </Link>
  );
}

type Variant = 'primary' | 'secondary' | 'yellow' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-white shadow-button hover:-translate-y-0.5 hover:shadow-button-hover',
  secondary: 'bg-white text-navy border border-input hover:border-primary',
  yellow: 'bg-yellow text-navy shadow-button-yellow hover:-translate-y-0.5',
  ghost: 'bg-transparent text-navy hover:bg-ice',
};

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-cobalt/40 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0';

export function Button({
  children,
  onClick,
  variant = 'primary',
  className = '',
  type = 'button',
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: Variant;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${BASE} ${VARIANTS[variant]} ${className}`}>
      {children}
    </button>
  );
}

export function ButtonLink({
  children,
  href,
  variant = 'primary',
  className = '',
}: {
  children: ReactNode;
  href: string;
  variant?: Variant;
  className?: string;
}) {
  return (
    <Link href={href} className={`${BASE} ${VARIANTS[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function Tag({ children, color = P.orange }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.09em]"
      style={{ backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`, color }}
    >
      {children}
    </span>
  );
}

export function OrganicEdge({ top, bottom }: { top: string; bottom: string }) {
  return (
    <div className="relative h-16 overflow-hidden" style={{ backgroundColor: top }} aria-hidden="true">
      <div className="absolute inset-x-0 bottom-0 h-8" style={{ backgroundColor: bottom }} />
      <div className="absolute -bottom-8 -left-[8%] h-24 w-[58%] rounded-[50%]" style={{ backgroundColor: bottom }} />
      <div className="absolute -bottom-7 right-[20%] h-20 w-[42%] rounded-[50%]" style={{ backgroundColor: bottom }} />
      <div className="absolute -bottom-10 -right-[10%] h-28 w-[42%] rounded-[50%]" style={{ backgroundColor: bottom }} />
    </div>
  );
}

export const inputClass =
  'mt-2 w-full rounded-[16px] border border-input bg-white px-4 py-3.5 text-sm font-medium text-navy outline-none transition placeholder:text-gray-placeholder focus:border-primary focus:ring-4 focus:ring-cobalt/20';

export function LoadingScreen({ text }: { text: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-sand px-5">
      <p className="animate-pulse text-center text-lg font-extrabold text-navy">{text}</p>
    </div>
  );
}

export function ErrorScreen({ message, backHref = '/dashboard', backLabel = 'Kembali ke dasbor' }: { message: string; backHref?: string; backLabel?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-sand px-5 text-center">
      <p role="alert" className="max-w-md rounded-[18px] border border-error-border bg-error-bg px-5 py-4 text-sm font-bold text-error-text">
        {message}
      </p>
      <Link href={backHref} className="text-sm font-extrabold text-primary hover:underline">
        ← {backLabel}
      </Link>
    </div>
  );
}

export function Alert({ tone = 'error', children }: { tone?: 'error' | 'success'; children: ReactNode }) {
  const cls =
    tone === 'error'
      ? 'border-error-border bg-error-bg text-error-text'
      : 'border-success-border bg-success-bg text-success-text';
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-[16px] border px-4 py-3 text-sm font-bold ${cls}`}>
      {children}
    </div>
  );
}
