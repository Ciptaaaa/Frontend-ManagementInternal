import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { enTranslations } from './locales/en';
import { idTranslations } from './locales/id';

const LANG_STORAGE_KEY = 'arsip_internal_lang';

const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
const initialLang = savedLang === 'en' || savedLang === 'id' ? savedLang : 'id';

i18n.use(initReactI18next).init({
  resources: {
    id: { translation: idTranslations },
    en: { translation: enTranslations },
  },
  lng: initialLang,
  fallbackLng: 'id',
  interpolation: {
    escapeValue: false,
  },
});

document.documentElement.lang = initialLang;

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(LANG_STORAGE_KEY, lng);
  document.documentElement.lang = lng;
});

export default i18n;
