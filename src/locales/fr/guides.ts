import common from './common';
import { guideLinks } from './menu';

// French translations - Guides section
export default {
  guides: {
    // Page title and hero section
    title: guideLinks.title,
    subtitle: 'Guides approfondis sur la cryptographie, la sécurité des paiements et la gestion HSM.',
    heroTagline: 'Maîtrisez les concepts derrière les outils.',
    
    // Category filters
    categories: {
      all: 'Tous les Guides',
      concept: 'Concept',
      tutorial: 'Tutoriel',
      bestPractice: 'Bonne Pratique',
    },
    
    // Article categories
    articleCategories: {
      Keys: 'Gestion des Clés',
      Payment: 'Sécurité des Paiements',
      Cipher: 'Chiffrement',
      Generic: 'Général',
      PKI: 'PKI & Certificats',
    },
    
    // List page
    featuredGuides: 'Guides Recommandés',
    latestGuides: 'Derniers Guides',
    allGuides: 'Tous les Guides',
    readMore: 'Lire la suite',
    minRead: 'min de lecture',
    lastUpdated: 'Dernière mise à jour',
    noArticles: 'Aucun article trouvé.',
    searchPlaceholder: 'Rechercher des guides...',
    exploreTools: guideLinks.exploreTools,
    noSearchResults: 'Aucun résultat de recherche',
    readNext: 'Lire la suite',
    
    // Article page
    onThisPage: common.common.onThisPage,
    relatedTool: 'Outil Associé',
    openTool: 'Ouvrir l\'Outil',
    needToCalculate: 'Besoin de calculer maintenant?',
    useOurTool: 'Utilisez notre outil gratuit {toolName} en ligne.',
    backToGuides: 'Retour aux Guides',
    articleNotFound: 'Article non trouvé',
    articleNotFoundDesc: 'L\'article demandé est introuvable.',
    invalidArticle: 'Article invalide',
    byTeam: 'Équipe HSM Kit',
    translationNotice: 'Cet article est affiché en anglais. La traduction sera bientôt disponible.',
    searchResults: 'Résultats de recherche',
    articlesCount: 'articles',
    previousArticle: '← Previous',
    nextArticle: 'Next →',
    searchResultsLabel: 'Search Results',
    noSearchResultsGuides: "No guides found. Try searching for 'AES' or 'Key'.",
    lastUpdatedLabel: 'Last Updated',
    byTeamLabel: 'By HSM Kit Team',
    
    // Breadcrumb
    home: 'Accueil',
    
    // SEO
    seoTitle: 'Base de Connaissances Sécurité - Guides HSM Kit',
    seoDescription: 'Guides et tutoriels approfondis sur la cryptographie, la sécurité des paiements, la gestion des clés et les opérations HSM.',
    seoKeywords: 'guide cryptographie, tutoriel sécurité paiements, documentation HSM, gestion des clés',

    // FAQ & Usage for SEO
    faqTitle: 'Questions Fréquentes',
    usageTitle: 'Comment Utiliser la Base de Connaissances',
    faqs: [
      { question: 'Quels sujets couvrent les guides ?', answer: 'Nos guides couvrent la gestion des clés (TR-31, KCV, division de clés), la sécurité des paiements (blocs PIN, DUKPT, CVV/CVC), les algorithmes de chiffrement (AES, DES, RSA, ECC) et les opérations HSM pour Thales, Futurex, Atalla et SafeNet.' },
      { question: 'Les guides sont-ils gratuits ?', answer: 'Oui, tous les guides sont entièrement gratuits. Aucune inscription ou connexion requise. Ils sont rédigés par l\'équipe HSM Kit pour aider les développeurs et professionnels de la sécurité à comprendre les concepts cryptographiques.' },
      { question: 'Puis-je utiliser les guides pour des systèmes de production ?', answer: 'Les guides sont des ressources éducatives. Bien que les concepts soient exacts, consultez toujours la documentation officielle du fournisseur et effectuez des examens de sécurité appropriés avant de les implémenter en environnement de production.' },
      { question: 'À quelle fréquence les guides sont-ils mis à jour ?', answer: 'Nous mettons régulièrement à jour les guides pour refléter les dernières normes, les changements d\'algorithmes et les meilleures pratiques en cryptographie et sécurité des paiements.' },
    ],
    usage: [
      'Parcourez les guides par catégorie : Gestion des clés, Sécurité des paiements, Chiffrement ou PKI & Certificats.',
      'Utilisez la barre de recherche pour trouver rapidement des guides sur des sujets spécifiques comme AES, TR-31 ou les blocs PIN.',
      'Chaque guide inclut des outils associés avec des liens directs pour pratiquer concrètement.',
      'Les guides sont disponibles en plusieurs langues, notamment le français et l\'anglais.',
    ],
    
    // Tags
    tags: {
      KCV: 'KCV',
      XOR: 'XOR',
      Compliance: 'Conformité',
      'PCI DSS': 'PCI DSS',
      'TR-31': 'TR-31',
      'Key Block': 'Bloc de Clé',
      'ANSI X9.143': 'ANSI X9.143',
      HSM: 'HSM',
      'PIN Block': 'Bloc PIN',
      'ISO 9564': 'ISO 9564',
      'Payment Security': 'Sécurité des Paiements',
      DUKPT: 'DUKPT',
      'Key Derivation': 'Dérivation de Clé',
      POS: 'TPE',
      ATM: 'DAB',
      CVV: 'CVV',
      CVC: 'CVC',
      'Card Security': 'Sécurité Carte',
      EMV: 'EMV',
    },
  },
};
