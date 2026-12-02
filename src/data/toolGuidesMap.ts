import articlesEn from './guides/en.json';
import articlesZh from './guides/zh.json';

interface RelatedGuide {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: number;
  language: 'en' | 'zh';
}

const chineseBySlug = new Map(articlesZh.map(article => [article.slug, article]));

const buildToolGuidesMap = (language: RelatedGuide['language']): Record<string, RelatedGuide[]> => {
  const map: Record<string, RelatedGuide[]> = {};

  for (const english of articlesEn) {
    const toolPath = english.relatedTool;
    if (toolPath) {
      const chinese = language === 'zh' ? chineseBySlug.get(english.slug) : undefined;
      const article = chinese ?? english;
      if (!map[toolPath]) {
        map[toolPath] = [];
      }
      map[toolPath].push({
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        category: article.category,
        readTime: article.readTime,
        language: chinese ? 'zh' : 'en',
      });
    }
  }

  return map;
};

const toolGuidesMap = { en: buildToolGuidesMap('en'), zh: buildToolGuidesMap('zh') };

export const getRelatedGuides = (toolPath: string, language: 'en' | 'zh' = 'en'): RelatedGuide[] => {
  return toolGuidesMap[language][toolPath] || [];
};

export type { RelatedGuide };
