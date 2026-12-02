import React, { useId, useLayoutEffect } from 'react';
import { Typography } from 'antd';
import { SEO } from './SEO';
import { useLanguage } from '../../hooks/useLanguage';
import { useTheme } from '../../hooks/useTheme';
import { normalizeSiteUrl } from '../../utils/publicUrl';
import { getLocalizedPagePath, getPageAlternates } from '../../utils/pagePath';

const { Title, Text } = Typography;

interface LegalSectionLink {
  id: string;
  title: string;
}

interface LegalPageLayoutProps {
  seoTitle: string;
  seoDescription: string;
  seoKeywords?: string;
  canonical: string;
  icon: React.ReactNode;
  title: string;
  lastUpdated: string;
  lastUpdatedDate: string;
  lastUpdatedDateTime: string;
  sections: LegalSectionLink[];
  children: React.ReactNode;
  structuredData?: object;
}

export const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({
  seoTitle,
  seoDescription,
  seoKeywords,
  canonical,
  icon,
  title,
  lastUpdated,
  lastUpdatedDate,
  lastUpdatedDateTime,
  sections,
  children,
  structuredData,
}) => {
  const { t, language } = useLanguage();
  const { isDark } = useTheme();
  const schemaId = useId();
  const englishPath = new URL(normalizeSiteUrl(canonical)).pathname;
  const canonicalUrl = `https://hsmkit.com${getLocalizedPagePath(englishPath, language)}`;
  const relatedPages = [
    { href: '/about/', label: t.footer.about },
    { href: '/editorial-policy/', label: t.footer.editorialPolicy },
    { href: '/authors/editorial-team/', label: t.footer.editorialTeam },
    { href: '/privacy-policy/', label: t.footer.privacyPolicy },
    { href: '/terms-of-service/', label: t.footer.termsOfService },
    { href: '/disclaimer/', label: t.footer.disclaimer },
  ].filter(({ href }) => href !== englishPath);

  const tableOfContents = (
    <nav className="legal-toc" aria-label={t.common.onThisPage}>
      <div className="legal-toc-title">{t.common.onThisPage}</div>
      <ol>
        {sections.map((section, index) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>
              <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              {section.title.replace(/^\d+\.\s*/, '')}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );

  useLayoutEffect(() => {
    if (!structuredData) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = `authority-schema-${schemaId}`;
    script.textContent = JSON.stringify(structuredData);
    document.head.appendChild(script);
    return () => script.remove();
  }, [schemaId, structuredData]);

  return (
    <>
      <SEO
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        canonical={canonicalUrl}
        alternates={getPageAlternates(englishPath)}
      />

      <article className={`legal-page${isDark ? ' legal-page-dark' : ''}`}>
        <header className="legal-header">
          <div className="legal-header-icon" aria-hidden="true">{icon}</div>
          <div>
            <Title level={1}>{title}</Title>
            <Text className="legal-updated">
              {lastUpdated}:{' '}
              <time dateTime={lastUpdatedDateTime}>{lastUpdatedDate}</time>
            </Text>
          </div>
        </header>

        <details className="legal-toc-mobile">
          <summary>{t.common.onThisPage}</summary>
          {tableOfContents}
        </details>

        <div className="legal-layout">
          <aside className="legal-sidebar">{tableOfContents}</aside>
          <div className="legal-document">
            {children}
            <nav className="legal-related" aria-label={title}>
              {relatedPages.map((page) => (
                <a href={getLocalizedPagePath(page.href, language)} key={page.href}>{page.label}</a>
              ))}
            </nav>
          </div>
        </div>
      </article>
    </>
  );
};

export default LegalPageLayout;
