import React, { useState, useMemo, useLayoutEffect } from 'react';
import { Card, Typography, Row, Col, Input, Empty, Button } from 'antd';
import { Link } from 'react-router-dom';
import { getGuideCategoryPath, getGuidesPath, getGuidesUrl } from '../../utils/guidesPath';
import type { Language, Translations } from '../../locales';
import {
  SearchOutlined,
  StarFilled,
  ClockCircleOutlined,
  RightOutlined,
  KeyOutlined,
  CreditCardOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import { SEO } from '../../components/common/SEO';
import { useLanguageContext as useLanguage } from '../../hooks/languageContext';
import { useTheme } from '../../hooks/useTheme';
import { type ArticleMeta, type CategoryKey, getCategoryIcon, getCategoryColor } from './shared';
import categoriesData from '../../data/guides/categories.json';
import { GuideTag } from './GuideTag';

// Import article metadata
import articlesEn from '../../data/guides/en.json';
import articlesZh from '../../data/guides/zh.json';

const { Title, Paragraph, Text } = Typography;

const articlesMap: Record<string, ArticleMeta[]> = {
  en: articlesEn as ArticleMeta[],
  zh: articlesZh as ArticleMeta[],
};

const walkthroughs = [
  { slug: 'message-parser-iso8583-guide', title: { en: 'ISO 8583 interoperability', zh: 'ISO 8583 联调' },
    description: { en: 'Parse, compare and rebuild a test message with EMV data.', zh: '解析、对比并重新组装一条含 EMV 数据的测试报文。' } },
  { slug: 'ssl-tls-certificate-guide', title: { en: 'Certificate renewal checks', zh: '证书换发排查' },
    description: { en: 'Check the chain, DNS SAN and validity of a certificate.', zh: '核对证书链、DNS SAN 和有效期。' } },
];

const guideSearchText = (article: ArticleMeta) => `${article.title} ${article.excerpt} ${article.tags.join(' ')}`.toLowerCase();

// Article Card Component
const ArticleCard: React.FC<{ 
  article: ArticleMeta; 
  isDark: boolean; 
  guides: Translations['guides'];
  compact?: boolean;
  language: Language;
}> = ({ article, isDark, guides, compact = false, language }) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Link
      to={getGuidesPath(language, article.slug)}
      data-guide-card
      data-guide-search={guideSearchText(article)}
      style={{ textDecoration: 'none', display: 'block', height: '100%' }}
    >
      <Card
        className="guide-article-card"
        hoverable
        style={{
          height: '100%',
          borderRadius: 12,
          border: isDark ? '1px solid #303030' : '1px solid #e5e7eb',
          background: isDark ? '#1f1f1f' : '#fff',
          transition: 'all 0.2s',
        }}
        styles={{ body: { padding: compact ? 16 : 20 } }}
      >
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          {/* Category Icon */}
          <div style={{ 
            flex: `0 0 ${compact ? 48 : 56}px`, 
            height: compact ? 48 : 56,
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            background: isDark ? '#2a2a4a' : '#f0f5ff', 
            borderRadius: 10,
          }}>
            {getCategoryIcon(article.category, compact ? 22 : 26)}
          </div>
          {/* Content */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <GuideTag
              color={getCategoryColor(article.category)} 
              style={{ marginBottom: 6, fontSize: 11 }}
            >
              {(guides as { articleCategories?: Record<string, string> }).articleCategories?.[article.category] || article.category}
            </GuideTag>
            <Title 
              level={5} 
              style={{ 
                marginTop: 4, 
                marginBottom: 6, 
                color: isDark ? '#e6e6e6' : '#1e293b',
                fontSize: compact ? 14 : 15,
                lineHeight: 1.4,
              }}
              ellipsis={{ rows: 2 }}
            >
              {article.title}
            </Title>
            {!compact && (
              <Paragraph 
                type="secondary" 
                ellipsis={{ rows: 2 }}
                style={{ marginBottom: 8, fontSize: 13, color: isDark ? '#a6a6a6' : undefined }}
              >
                {article.excerpt}
              </Paragraph>
            )}
            <div style={{ fontSize: 11, color: isDark ? '#8c8c8c' : '#999' }}>
              <ClockCircleOutlined style={{ marginRight: 4 }} />
              {formatDate(article.lastModified)} · {article.readTime} {guides.minRead}
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
};

// Category Section Component (Netflix-style row)
const CategorySection: React.FC<{
  title: string;
  icon: React.ReactNode;
  articles: ArticleMeta[];
  isDark: boolean;
  guides: Translations['guides'];
  viewAllPath?: string;
  language: Language;
}> = ({ title, icon, articles, isDark, guides, viewAllPath, language }) => {
  if (articles.length === 0) return null;

  return (
    <div data-guide-section style={{ marginBottom: 48 }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: 20 
      }}>
        <Title
          level={4}
          className="guides-category-title"
          style={{
            margin: 0,
            color: isDark ? '#e6e6e6' : '#1e293b',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span>
          <span>{title}</span>
        </Title>
        {articles.length > 4 && viewAllPath && (
          <Link to={viewAllPath}>
            <Button type="link" style={{ padding: 0, height: 'auto' }}>
              View all <RightOutlined />
            </Button>
          </Link>
        )}
      </div>
      <Row gutter={[16, 16]}>
        {articles.slice(0, 4).map(article => (
          <Col xs={24} sm={12} md={12} lg={6} key={article.slug}>
            <ArticleCard article={article} isDark={isDark} guides={guides} compact language={language} />
          </Col>
        ))}
      </Row>
    </div>
  );
};

const GuidesListPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { isDark } = useTheme();
  const guides = t.guides;

  const [searchTerm, setSearchTerm] = useState('');

  // Get articles for current language, fallback to English
  const articles = useMemo(() => {
    return articlesMap[language] || articlesMap.en;
  }, [language]);

  // Sort articles by lastModified
  const sortedArticles = useMemo(() => {
    return [...articles].sort((a, b) => 
      new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()
    );
  }, [articles]);

  const canonical = getGuidesUrl(language);

  useLayoutEffect(() => {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: guides.seoTitle || 'Security Knowledge Base - HSM Kit Guides',
      description: guides.seoDescription || 'In-depth guides on cryptography, payment security, and HSM management.',
      url: canonical,
      inLanguage: language === 'zh' ? 'zh-CN' : 'en',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: sortedArticles.length,
        itemListElement: sortedArticles.map((article, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Article',
            name: article.title,
            url: `https://hsmkit.com${getGuidesPath(language, article.slug)}`,
          },
        })),
      },
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'guides-collection-schema';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
    return () => script.remove();
  }, [canonical, guides.seoDescription, guides.seoTitle, language, sortedArticles]);

  // Featured articles
  const featuredArticles = useMemo(() => {
    return sortedArticles.filter(a => a.isFeatured).slice(0, 2);
  }, [sortedArticles]);

  // Articles by category
  const articlesByCategory = useMemo(() => {
    const categories: Record<CategoryKey, ArticleMeta[]> = {
      Keys: [],
      Payment: [],
      Cipher: [],
      PKI: [],
      Generic: [],
    };
    
    sortedArticles.forEach(article => {
      if (article.category in categories) {
        categories[article.category as CategoryKey].push(article);
      }
    });
    
    return categories;
  }, [sortedArticles]);

  // Search filtered articles
  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return null;
    
    const search = searchTerm.trim().toLowerCase();
    return sortedArticles.filter(article => guideSearchText(article).includes(search));
  }, [sortedArticles, searchTerm]);

  const categories: { key: CategoryKey; label: string; color: string; icon: React.ReactNode }[] = [
    { key: 'Keys', label: guides.articleCategories?.Keys || 'Key Management', color: '#faad14', icon: <KeyOutlined /> },
    { key: 'Payment', label: guides.articleCategories?.Payment || 'Payment Security', color: '#1677ff', icon: <CreditCardOutlined /> },
    { key: 'Cipher', label: guides.articleCategories?.Cipher || 'Encryption', color: '#52c41a', icon: <LockOutlined /> },
    { key: 'PKI', label: guides.articleCategories?.PKI || 'PKI & Certificates', color: '#13c2c2', icon: <SafetyCertificateOutlined /> },
    { key: 'Generic', label: guides.articleCategories?.Generic || 'General', color: '#722ed1', icon: <ToolOutlined /> },
  ];

  // Show search results or category filter results
  const showFilteredView = searchResults !== null;
  const filteredArticles = searchResults || [];

  return (
    <>
      <SEO
        title={guides.seoTitle || 'Security Knowledge Base - HSM Kit Guides'}
        description={guides.seoDescription || 'In-depth guides on cryptography, payment security, and HSM management.'}
        keywords={guides.seoKeywords}
        canonical={canonical}
        ogImage={`https://hsmkit.com/og/guides/${language === 'zh' ? 'zh' : 'en'}/index.png`}
        ogImageWidth={1200}
        ogImageHeight={630}
        ogImageAlt={guides.seoTitle || 'HSM Kit Security Knowledge Base'}
        alternates={[
          { lang: 'en', href: getGuidesUrl('en') },
          { lang: 'zh', href: getGuidesUrl('zh') },
          { lang: 'x-default', href: getGuidesUrl('en') },
        ]}
      />
      <div className="guides-page-shell">
      {/* Hero Section */}
      <div style={{ 
        textAlign: 'center', 
        marginBottom: 48,
        padding: '48px 24px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: 16,
        color: '#fff'
      }}>
        <Title level={1} style={{ color: '#fff', marginBottom: 16, fontSize: 'clamp(28px, 5vw, 42px)' }}>
          📚 {guides.title || 'Security Knowledge Base'}
        </Title>
        <Title level={3} style={{ color: 'rgba(255,255,255,0.9)', fontWeight: 400, marginBottom: 24 }}>
          {guides.heroTagline || 'Master the concepts behind the tools.'}
        </Title>
        <Paragraph style={{ 
          color: 'rgba(255,255,255,0.85)', 
          fontSize: 16, 
          maxWidth: 700, 
          margin: '0 auto 32px',
          lineHeight: 1.8
        }}>
          {guides.subtitle || 'In-depth guides on cryptography, payment security, and HSM management.'}
        </Paragraph>
        
        {/* Search Bar */}
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 16px' }}>
          <Input.Search
            className="guides-search-input"
            placeholder={guides.searchPlaceholder || 'Search guides, algorithms, or concepts...'}
            size="large"
            enterButton={<SearchOutlined style={{ fontSize: 18 }} />}
            allowClear
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {/* Category Quick Filters */}
      <div 
        className="guides-category-filter"
        style={{ 
          marginBottom: 32, 
          display: 'flex', 
          gap: 8, 
          overflowX: 'auto', 
          paddingBottom: 4,
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <GuideTag
          style={{
            cursor: 'pointer',
            padding: '8px 20px',
            fontSize: 14,
            borderRadius: 20,
            border: 'none',
            background: '#722ed1',
            color: '#fff',
            transition: 'all 0.2s',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {guides.categories?.all || 'All'} ({articles.length})
        </GuideTag>
        {categories.filter(cat => articlesByCategory[cat.key].length > 0).map(cat => {
          const categorySlug = categoriesData.find(item => item.category === cat.key)?.slug || cat.key.toLowerCase();
          return (
          <Link key={cat.key} to={getGuideCategoryPath(language, categorySlug)} style={{ flexShrink: 0 }}>
          <GuideTag
            style={{
              cursor: 'pointer',
              padding: '8px 20px',
              fontSize: 14,
              borderRadius: 20,
              border: '1px solid #d9d9d9',
              background: isDark ? '#2a2a2a' : '#fff',
              color: isDark ? '#e6e6e6' : '#595959',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center' }}>{cat.icon}</span>
            <span>{cat.label} ({articlesByCategory[cat.key].length})</span>
          </GuideTag>
          </Link>
        )})}
      </div>

      {/* Filtered View (Search or Category) */}
      {showFilteredView ? (
        <div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: 24 
          }}>
            <Title level={3} style={{ margin: 0, color: isDark ? '#e6e6e6' : '#1e293b' }}>
              {`🔍 ${guides.searchResults || 'Search Results'}: "${searchTerm}"`}
            </Title>
            <Text type="secondary">{filteredArticles.length} {guides.articlesCount || 'articles'}</Text>
          </div>
          
          {filteredArticles.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <span style={{ color: isDark ? '#8c8c8c' : '#595959' }}>
                  {guides.noSearchResults || `No guides found. Try searching for 'AES' or 'Key'.`}
                </span>
              }
              style={{ 
                padding: '48px 24px',
                background: isDark ? '#1f1f1f' : '#fafafa',
                borderRadius: 12 
              }}
            />
          ) : (
            <Row gutter={[16, 16]}>
              {filteredArticles.map(article => (
                <Col xs={24} sm={12} md={8} lg={6} key={article.slug}>
                  <ArticleCard article={article} isDark={isDark} guides={guides} compact language={language} />
                </Col>
              ))}
            </Row>
          )}
        </div>
      ) : (
        /* Netflix-style Category Blocks View */
        <>
          <section aria-labelledby="guide-walkthroughs" data-guide-walkthroughs style={{ marginBottom: 32 }}>
            <Title id="guide-walkthroughs" level={4}>{language === 'zh' ? '实操流程' : 'Walkthroughs'}</Title>
            <Row gutter={[16, 16]}>
              {walkthroughs.map(guide => <Col key={guide.slug} xs={24} sm={12}>
                <Card size="small" style={{ height: '100%' }}>
                  <Link to={getGuidesPath(language, guide.slug)}>{guide.title[language === 'zh' ? 'zh' : 'en']}</Link>
                  <div><Text type="secondary">{guide.description[language === 'zh' ? 'zh' : 'en']}</Text></div>
                </Card>
              </Col>)}
            </Row>
          </section>
          {/* Featured Section */}
          {featuredArticles.length > 0 && (
            <div data-guide-section style={{ marginBottom: 48 }}>
              <Title level={4} style={{ marginBottom: 20, color: isDark ? '#e6e6e6' : '#1e293b' }}>
                <StarFilled style={{ color: '#faad14', marginRight: 8 }} />
                {guides.featuredGuides || 'Featured Guides'}
              </Title>
              <Row gutter={[24, 24]}>
                {featuredArticles.map(article => (
                  <Col xs={24} md={12} key={article.slug}>
                    <Link
                      to={getGuidesPath(language, article.slug)}
                      data-guide-card
                      data-guide-search={guideSearchText(article)}
                      style={{ textDecoration: 'none', display: 'block' }}
                    >
                      <Card
                        className="guide-article-card guide-featured-card"
                        hoverable
                        style={{
                          borderRadius: 16,
                          border: isDark ? '1px solid #303030' : '1px solid #e5e7eb',
                          boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.3)' : '0 4px 16px rgba(0,0,0,0.1)',
                          background: isDark 
                            ? 'linear-gradient(135deg, #1f1f1f 0%, #2a2a3a 100%)' 
                            : 'linear-gradient(135deg, #fff 0%, #f8fafc 100%)',
                        }}
                        styles={{ body: { padding: 28 } }}
                      >
                        <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
                          <div style={{ 
                            flex: '0 0 72px', 
                            height: 72,
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            background: `linear-gradient(135deg, ${getCategoryColor(article.category)}20 0%, ${getCategoryColor(article.category)}40 100%)`,
                            borderRadius: 16,
                          }}>
                            {getCategoryIcon(article.category, 32)}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ marginBottom: 8 }}>
                              <GuideTag color={getCategoryColor(article.category)}>
                                {guides.articleCategories?.[article.category as keyof typeof guides.articleCategories] || article.category}
                              </GuideTag>
                              <StarFilled style={{ color: '#faad14', marginLeft: 8 }} />
                            </div>
                            <Title level={4} style={{ marginBottom: 8, color: isDark ? '#e6e6e6' : '#1e293b' }}>
                              {article.title}
                            </Title>
                            <Paragraph 
                              type="secondary" 
                              ellipsis={{ rows: 2 }}
                              style={{ marginBottom: 12, color: isDark ? '#a6a6a6' : undefined }}
                            >
                              {article.excerpt}
                            </Paragraph>
                            <div style={{ fontSize: 12, color: isDark ? '#8c8c8c' : '#666' }}>
                              <ClockCircleOutlined style={{ marginRight: 4 }} />
                              {article.readTime} {guides.minRead || 'min read'}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </Col>
                ))}
              </Row>
            </div>
          )}

          {/* Category Sections (Netflix-style rows) */}
          {categories.map(cat => (
            <CategorySection
              key={cat.key}
              title={cat.label}
              icon={cat.icon}
              articles={articlesByCategory[cat.key]}
              isDark={isDark}
              guides={guides}
              viewAllPath={getGuideCategoryPath(language, categoriesData.find(item => item.category === cat.key)?.slug || cat.key.toLowerCase())}
              language={language}
            />
          ))}
        </>
      )}
      </div>
    </>
  );
};

export default GuidesListPage;
