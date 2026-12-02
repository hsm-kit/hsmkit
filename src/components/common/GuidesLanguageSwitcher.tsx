import { useLocation } from 'react-router-dom';
import { useLanguageContext } from '../../hooks/languageContext';
import { getGuidesContentLanguage, getGuidesPath, getGuidesSlug } from '../../utils/guidesPath';
import HeaderLanguageMenu from './HeaderLanguageMenu';

const guideLanguageOptions = [
  { value: 'en' as const, label: 'English' },
  { value: 'zh' as const, label: '中文' },
];

const GuidesLanguageSwitcher: React.FC = () => {
  const { language } = useLanguageContext();
  const { pathname, search, hash } = useLocation();
  const slug = getGuidesSlug(pathname) ?? undefined;

  return (
    <HeaderLanguageMenu
      language={language === 'zh' ? 'zh' : 'en'}
      options={guideLanguageOptions}
      getHref={nextLanguage => `${getGuidesPath(getGuidesContentLanguage(nextLanguage), slug)}${search}${hash}`}
      className="guides-language-switcher"
    />
  );
};

export default GuidesLanguageSwitcher;
