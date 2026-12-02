import common from './common';
import { guideLinks } from './menu';

// Korean translations - Guides section
export default {
  guides: {
    // Page title and hero section
    title: guideLinks.title,
    subtitle: '암호화, 결제 보안 및 HSM 관리에 대한 심층 가이드.',
    heroTagline: '도구 뒤에 있는 개념을 마스터하세요.',
    
    // Category filters
    categories: {
      all: '모든 가이드',
      concept: '개념',
      tutorial: '튜토리얼',
      bestPractice: '모범 사례',
    },
    
    // Article categories
    articleCategories: {
      Keys: '키 관리',
      Payment: '결제 보안',
      Cipher: '암호화',
      Generic: '일반',
      PKI: 'PKI & 인증서',
    },
    
    // List page
    featuredGuides: '주요 가이드',
    latestGuides: '최신 가이드',
    allGuides: '모든 가이드',
    readMore: '더 읽기',
    minRead: '분 읽기',
    lastUpdated: '마지막 업데이트',
    noArticles: '기사를 찾을 수 없습니다.',
    searchPlaceholder: '가이드 검색...',
    exploreTools: guideLinks.exploreTools,
    noSearchResults: '검색 결과가 없습니다',
    readNext: '다음 읽기',
    
    // Article page
    onThisPage: common.common.onThisPage,
    relatedTool: '관련 도구',
    openTool: '도구 열기',
    needToCalculate: '지금 계산이 필요하신가요?',
    useOurTool: '무료 온라인 {toolName} 도구를 사용하세요.',
    backToGuides: '가이드로 돌아가기',
    articleNotFound: '기사를 찾을 수 없습니다',
    articleNotFoundDesc: '요청하신 기사를 찾을 수 없습니다.',
    invalidArticle: '유효하지 않은 기사',
    byTeam: 'HSM Kit 팀',
    translationNotice: '이 기사는 영어로 표시됩니다. 번역이 곧 제공될 예정입니다.',
    searchResults: '검색 결과',
    articlesCount: '개 기사',
    previousArticle: '← Previous',
    nextArticle: 'Next →',
    searchResultsLabel: 'Search Results',
    noSearchResultsGuides: "No guides found. Try searching for 'AES' or 'Key'.",
    lastUpdatedLabel: 'Last Updated',
    byTeamLabel: 'By HSM Kit Team',
    
    // Breadcrumb
    home: '홈',
    
    // SEO
    seoTitle: '보안 지식 베이스 - HSM Kit 가이드',
    seoDescription: '암호화, 결제 보안, 키 관리 및 HSM 운영에 대한 심층 가이드 및 튜토리얼.',
    seoKeywords: '암호화 가이드, 결제 보안 튜토리얼, HSM 문서, 키 관리',

    // FAQ & Usage for SEO
    faqTitle: '자주 묻는 질문',
    usageTitle: '지식 베이스 사용법',
    faqs: [
      { question: '가이드는 어떤 주제를 다루나요?', answer: '키 관리(TR-31, KCV, 키 분할), 결제 보안(PIN 블록, DUKPT, CVV/CVC), 암호화 알고리즘(AES, DES, RSA, ECC), Thales·Futurex·Atalla·SafeNet HSM 운영을 다룹니다.' },
      { question: '가이드는 무료인가요?', answer: '네, 모든 가이드는 완전 무료입니다. 등록이나 로그인이 필요 없습니다. HSM Kit 팀이 암호화 개념을 이해하는 데 도움을 주기 위해 작성했습니다.' },
      { question: '가이드를 프로덕션 시스템에 사용할 수 있나요?', answer: '가이드는 교육 자료입니다. 개념은 정확하지만, 프로덕션 환경에서 구현하기 전에 공식 벤더 문서를 참조하고 적절한 보안 검토를 수행하세요.' },
      { question: '가이드는 얼마나 자주 업데이트되나요?', answer: '암호화 및 결제 보안 분야의 최신 표준, 알고리즘 변경, 모범 사례를 반영하기 위해 정기적으로 가이드를 업데이트합니다.' },
    ],
    usage: [
      '카테고리별로 가이드 탐색: 키 관리, 결제 보안, 암호화, PKI 및 인증서.',
      '검색 바를 사용하여 AES, TR-31, PIN 블록 등 특정 주제의 가이드를 빠르게 검색.',
      '각 가이드에는 관련 도구가 포함되어 있어 직접 링크로 실습할 수 있습니다.',
      '가이드는 한국어와 영어를 포함한 여러 언어로 제공됩니다.',
    ],
    
    // Tags
    tags: {
      KCV: 'KCV',
      XOR: 'XOR',
      Compliance: '컴플라이언스',
      'PCI DSS': 'PCI DSS',
      'TR-31': 'TR-31',
      'Key Block': '키 블록',
      'ANSI X9.143': 'ANSI X9.143',
      HSM: 'HSM',
      'PIN Block': 'PIN 블록',
      'ISO 9564': 'ISO 9564',
      'Payment Security': '결제 보안',
      DUKPT: 'DUKPT',
      'Key Derivation': '키 파생',
      POS: 'POS',
      ATM: 'ATM',
      CVV: 'CVV',
      CVC: 'CVC',
      'Card Security': '카드 보안',
      EMV: 'EMV',
    },
  },
};
