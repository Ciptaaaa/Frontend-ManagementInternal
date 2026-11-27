import React from 'react';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../atoms/BrandLogo';
import { LanguageSwitcher } from '../molecules/LanguageSwitcher';
import { ThemeSwitcher } from '../molecules/ThemeSwitcher';

export function AuthLayoutTemplate({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();

  return (
    <div
      className="min-h-dvh flex flex-col justify-between p-4 sm:p-6 lg:p-10"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <header
        className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed"
        style={{ borderColor: 'var(--border-strong)' }}
      >
        <BrandLogo
          size="md"
          title={t('common.appName')}
          subtitle={t('common.portalLabel')}
        />
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto my-6 sm:my-10">
        {children}
      </main>

      <footer
        className="max-w-5xl w-full mx-auto pt-4 border-t border-dashed text-xs flex flex-wrap justify-between gap-2"
        style={{
          color: 'var(--text-secondary)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <span>{t('login.footerLeft')}</span>
        <span className="font-mono">{t('login.footerRight')}</span>
      </footer>
    </div>
  );
}
