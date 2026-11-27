import { useTranslation } from 'react-i18next';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const currentLang = i18n.language?.startsWith('en') ? 'en' : 'id';

  const toggleLanguage = () => {
    const nextLang = currentLang === 'id' ? 'en' : 'id';
    i18n.changeLanguage(nextLang);
  };

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={t('common.switchLang')}
      title={t('common.switchLang')}
      className="size-11 shrink-0 rounded-md border text-xs font-mono font-bold inline-flex items-center justify-center transition-colors"
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-muted)',
        color: 'var(--text-primary)',
      }}
    >
      {currentLang.toUpperCase()}
    </button>
  );
}
