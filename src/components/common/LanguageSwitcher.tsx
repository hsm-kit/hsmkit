import { useLanguageContext as useLanguage } from '../../hooks/languageContext';
import type { Language } from '../../locales';
import HeaderLanguageMenu from './HeaderLanguageMenu';
import { useLocation } from 'react-router-dom';
import { getLocalizedPagePath, isEnglishOnlyPage } from '../../utils/pagePath';

// 语言选项 - 提取到组件外部避免重复创建
const languageOptions: Array<{ value: Language; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
];

const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage } = useLanguage();
  const { pathname, search, hash } = useLocation();
  const getHref = (nextLanguage: Language) => {
    if (isEnglishOnlyPage(pathname) && nextLanguage !== 'en') return getLocalizedPagePath('/', nextLanguage);
    return getLocalizedPagePath(`${pathname}${search}${hash}`, nextLanguage);
  };

  return (
    <HeaderLanguageMenu
      language={language}
      options={languageOptions}
      getHref={getHref}
      onSelect={setLanguage}
      className="language-switcher"
    />
  );
};

export default LanguageSwitcher;

