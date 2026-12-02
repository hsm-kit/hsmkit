import common from './common';
import { guideLinks } from './menu';

// Japanese translations - Guides section
export default {
  guides: {
    // Page title and hero section
    title: guideLinks.title,
    subtitle: '暗号化、決済セキュリティ、HSM管理に関する詳細ガイド。',
    heroTagline: 'ツールの背後にある概念をマスターする。',
    
    // Category filters
    categories: {
      all: 'すべてのガイド',
      concept: 'コンセプト',
      tutorial: 'チュートリアル',
      bestPractice: 'ベストプラクティス',
    },
    
    // Article categories
    articleCategories: {
      Keys: '鍵管理',
      Payment: '決済セキュリティ',
      Cipher: '暗号化',
      Generic: '一般',
      PKI: 'PKI & 証明書',
    },
    
    // List page
    featuredGuides: '注目のガイド',
    latestGuides: '最新ガイド',
    allGuides: 'すべてのガイド',
    readMore: '続きを読む',
    minRead: '分で読める',
    lastUpdated: '最終更新',
    noArticles: '記事が見つかりません。',
    searchPlaceholder: 'ガイドを検索...',
    exploreTools: guideLinks.exploreTools,
    noSearchResults: '検索結果がありません',
    readNext: '続きを読む',
    
    // Article page
    onThisPage: common.common.onThisPage,
    relatedTool: '関連ツール',
    openTool: 'ツールを開く',
    needToCalculate: '今すぐ計算が必要ですか？',
    useOurTool: '無料のオンライン{toolName}ツールをご利用ください。',
    backToGuides: 'ガイドに戻る',
    articleNotFound: '記事が見つかりません',
    articleNotFoundDesc: 'リクエストされた記事が見つかりませんでした。',
    invalidArticle: '無効な記事',
    byTeam: 'HSM Kit チーム',
    translationNotice: 'この記事は英語で表示されています。翻訳は近日公開予定です。',
    searchResults: '検索結果',
    articlesCount: '件の記事',
    previousArticle: '← Previous',
    nextArticle: 'Next →',
    searchResultsLabel: 'Search Results',
    noSearchResultsGuides: "No guides found. Try searching for 'AES' or 'Key'.",
    lastUpdatedLabel: 'Last Updated',
    byTeamLabel: 'By HSM Kit Team',
    
    // Breadcrumb
    home: 'ホーム',
    
    // SEO
    seoTitle: 'セキュリティナレッジベース - HSM Kit ガイド',
    seoDescription: '暗号化、決済セキュリティ、鍵管理、HSM操作に関する詳細なガイドとチュートリアル。',
    seoKeywords: '暗号化ガイド, 決済セキュリティチュートリアル, HSMドキュメント, 鍵管理',

    // FAQ & Usage for SEO
    faqTitle: 'よくある質問',
    usageTitle: 'ナレッジベースの使い方',
    faqs: [
      { question: 'ガイドはどのようなトピックをカバーしていますか？', answer: '鍵管理（TR-31、KCV、鍵分割）、決済セキュリティ（PINブロック、DUKPT、CVV/CVC）、暗号化アルゴリズム（AES、DES、RSA、ECC）、Thales・Futurex・Atalla・SafeNetのHSM操作をカバーしています。' },
      { question: 'ガイドは無料で読めますか？', answer: 'はい、すべてのガイドは完全に無料です。登録やログインは不要です。HSM Kitチームが暗号化の概念を理解するために作成しました。' },
      { question: 'ガイドを本番システムに使用できますか？', answer: 'ガイドは教育リソースです。概念は正確ですが、本番環境で実装する前に、必ずベンダーの公式ドキュメントを確認し、適切なセキュリティレビューを実施してください。' },
      { question: 'ガイドはどのくらい更新されますか？', answer: '暗号化と決済セキュリティの最新標準、アルゴリズムの変更、ベストプラクティスを反映するため、定期的にガイドを更新しています。' },
    ],
    usage: [
      'カテゴリ別にガイドを閲覧：鍵管理、決済セキュリティ、暗号化、PKIと証明書。',
      '検索バーを使用して、AES、TR-31、PINブロックなどの特定のトピックのガイドをすばやく検索。',
      '各ガイドには関連ツールが含まれ、直接リンクで実践的に学べます。',
      'ガイドは日本語と英語を含む複数の言語で利用可能です。',
    ],
    
    // Tags
    tags: {
      KCV: 'KCV',
      XOR: 'XOR',
      Compliance: 'コンプライアンス',
      'PCI DSS': 'PCI DSS',
      'TR-31': 'TR-31',
      'Key Block': 'キーブロック',
      'ANSI X9.143': 'ANSI X9.143',
      HSM: 'HSM',
      'PIN Block': 'PINブロック',
      'ISO 9564': 'ISO 9564',
      'Payment Security': '決済セキュリティ',
      DUKPT: 'DUKPT',
      'Key Derivation': '鍵導出',
      POS: 'POS',
      ATM: 'ATM',
      CVV: 'CVV',
      CVC: 'CVC',
      'Card Security': 'カードセキュリティ',
      EMV: 'EMV',
    },
  },
};
