import common from './common';
import { guideLinks } from './menu';

// English translations - Guides section
export default {
  guides: {
    // Page title and hero section
    title: guideLinks.title,
    subtitle: 'In-depth guides on cryptography, payment security, and HSM management.',
    heroTagline: 'Master the concepts behind the tools.',
    searchPlaceholder: 'Search guides, algorithms, or concepts...',
    
    // Header button
    exploreTools: guideLinks.exploreTools,
    
    // Category filters
    categories: {
      all: 'All Guides',
      concept: 'Concept',
      tutorial: 'Tutorial',
      bestPractice: 'Best Practice',
    },
    
    // Article categories (mapped from tool categories)
    articleCategories: {
      Keys: 'Key Management',
      Payment: 'Payment Security',
      Cipher: 'Encryption',
      Generic: 'General',
      PKI: 'PKI & Certificates',
    },
    
    // List page
    featuredGuides: 'Featured Guides',
    latestGuides: 'Latest Guides',
    allGuides: 'All Guides',
    readMore: 'Read more',
    minRead: 'min read',
    lastUpdated: 'Last Updated',
    noArticles: 'No articles found.',
    noSearchResults: 'No guides found for "{term}". Try searching for \'AES\' or \'Key\'.',
    
    // Article page
    onThisPage: common.common.onThisPage,
    relatedTool: 'Related Tool',
    openTool: 'Open Tool',
    needToCalculate: 'Need to calculate this now?',
    useOurTool: 'Use our free online {toolName} tool.',
    backToGuides: 'Back to Guides',
    readNext: 'Read Next',
    articleNotFound: 'Article Not Found',
    articleNotFoundDesc: 'The requested article could not be found.',
    invalidArticle: 'Invalid article',
    byTeam: 'By HSM Kit Team',
    translationNotice: 'This article is displayed in English. Translation is coming soon.',
    searchResults: 'Search Results',
    articlesCount: 'articles',
    
    // Breadcrumb
    home: 'Home',
    
    // SEO
    seoTitle: 'Security Knowledge Base - HSM Kit Guides',
    seoDescription: 'In-depth guides and tutorials on cryptography, payment security, key management, and HSM operations. Learn encryption concepts with practical examples.',
    seoKeywords: 'cryptography guide, payment security tutorial, HSM documentation, key management, TR-31, DUKPT, PIN block, KCV, encryption tutorial',

    // FAQ & Usage for SEO
    faqTitle: 'Guides FAQ',
    usageTitle: 'How to Use the Knowledge Base',
    faqs: [
      { question: 'What topics do the guides cover?', answer: 'Our guides cover key management (TR-31, KCV, key splitting), payment security (PIN blocks, DUKPT, CVV/CVC), encryption algorithms (AES, DES, RSA, ECC), and HSM operations for Thales, Futurex, Atalla, and SafeNet.' },
      { question: 'Are the guides free to read?', answer: 'Yes, all guides are completely free. No registration or login required. They are written by the HSM Kit team to help developers and security professionals understand cryptographic concepts.' },
      { question: 'Can I use the guides for production systems?', answer: 'The guides are educational resources. While the concepts are accurate, always consult official vendor documentation and conduct proper security reviews before implementing in production environments.' },
      { question: 'How often are the guides updated?', answer: 'We regularly update guides to reflect the latest standards, algorithm changes, and best practices in cryptography and payment security.' },
    ],
    usage: [
      'Browse guides by category: Key Management, Payment Security, Encryption, or PKI & Certificates.',
      'Use the search bar to quickly find guides on specific topics like AES, TR-31, or PIN blocks.',
      'Each guide includes related tools with direct links to try the concepts hands-on.',
      'Guides are available in multiple languages including English and Chinese.',
    ],
    
    // Tags
    tags: {
      KCV: 'KCV',
      XOR: 'XOR',
      Compliance: 'Compliance',
      'PCI DSS': 'PCI DSS',
      'TR-31': 'TR-31',
      'Key Block': 'Key Block',
      'ANSI X9.143': 'ANSI X9.143',
      HSM: 'HSM',
      'PIN Block': 'PIN Block',
      'ISO 9564': 'ISO 9564',
      'Payment Security': 'Payment Security',
      DUKPT: 'DUKPT',
      'Key Derivation': 'Key Derivation',
      POS: 'POS',
      ATM: 'ATM',
      CVV: 'CVV',
      CVC: 'CVC',
      'Card Security': 'Card Security',
      EMV: 'EMV',
    },

    // Navigation
    previousArticle: '← Previous',
    nextArticle: 'Next →',
    searchResultsLabel: 'Search Results',
    noSearchResultsGuides: "No guides found. Try searching for 'AES' or 'Key'.",
    lastUpdatedLabel: 'Last Updated',
    byTeamLabel: 'By HSM Kit Team',
  },
};
