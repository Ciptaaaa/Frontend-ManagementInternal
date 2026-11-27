import { BookMarked } from 'lucide-react';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  showText?: boolean;
  title?: string;
  subtitle?: string;
}

export function BrandLogo({
  size = 'md',
  showText = true,
  title = 'Arsip Personalia & Kas',
  subtitle,
}: BrandLogoProps) {
  const boxSize = size === 'sm' ? 'size-9' : 'size-10';
  const iconSize = size === 'sm' ? 'size-4' : 'size-5';

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className={`${boxSize} shrink-0 rounded-md border flex items-center justify-center relative`}
        style={{
          backgroundColor: 'var(--brand-primary)',
          borderColor: 'var(--brand-primary)',
          color: 'var(--brand-on-primary)',
        }}
        aria-hidden="true"
      >
        <BookMarked className={iconSize} strokeWidth={2} />
        <span
          className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-xs border"
          style={{
            backgroundColor: 'var(--accent-stamp)',
            borderColor: 'var(--bg-surface)',
          }}
        />
      </div>
      {showText && (
        <div className="min-w-0 flex-1">
          {subtitle && (
            <span
              className="text-xs font-mono uppercase tracking-wider block leading-tight"
              style={{ color: 'var(--text-secondary)' }}
            >
              {subtitle}
            </span>
          )}
          <span className="font-bold text-sm sm:text-base tracking-tight block leading-snug">
            {title}
          </span>
        </div>
      )}
    </div>
  );
}
