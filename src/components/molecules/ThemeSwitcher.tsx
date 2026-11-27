import { useTranslation } from 'react-i18next';
import { AnimatedThemeToggler } from '@/components/atoms/ui/animated-theme-toggler';
import { useTheme } from '@/context/ThemeContext';

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();

  const label =
    theme === 'dark' ? t('common.switchToLight') : t('common.switchToDark');

  return (
    <AnimatedThemeToggler
      theme={theme}
      onThemeChange={setTheme}
      aria-label={label}
      title={label}
      className="size-11 shrink-0 inline-flex items-center justify-center rounded-md border transition-colors"
      style={{
        backgroundColor: 'var(--bg-muted)',
        borderColor: 'var(--border-strong)',
        color: 'var(--text-primary)',
      }}
    />
  );
}
