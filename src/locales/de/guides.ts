import common from './common';
import { guideLinks } from './menu';

// German translations - Guides section
export default {
  guides: {
    // Page title and hero section
    title: guideLinks.title,
    subtitle: 'Ausführliche Anleitungen zu Kryptographie, Zahlungssicherheit und HSM-Management.',
    heroTagline: 'Beherrschen Sie die Konzepte hinter den Werkzeugen.',
    
    // Category filters
    categories: {
      all: 'Alle Anleitungen',
      concept: 'Konzept',
      tutorial: 'Tutorial',
      bestPractice: 'Best Practice',
    },
    
    // Article categories
    articleCategories: {
      Keys: 'Schlüsselverwaltung',
      Payment: 'Zahlungssicherheit',
      Cipher: 'Verschlüsselung',
      Generic: 'Allgemein',
      PKI: 'PKI & Zertifikate',
    },
    
    // List page
    featuredGuides: 'Empfohlene Anleitungen',
    latestGuides: 'Neueste Anleitungen',
    allGuides: 'Alle Anleitungen',
    readMore: 'Weiterlesen',
    minRead: 'Min. Lesezeit',
    lastUpdated: 'Zuletzt aktualisiert',
    noArticles: 'Keine Artikel gefunden.',
    searchPlaceholder: 'Anleitungen suchen...',
    exploreTools: guideLinks.exploreTools,
    noSearchResults: 'Keine Suchergebnisse',
    readNext: 'Weiterlesen',
    
    // Article page
    onThisPage: common.common.onThisPage,
    relatedTool: 'Verwandtes Werkzeug',
    openTool: 'Werkzeug öffnen',
    needToCalculate: 'Müssen Sie jetzt berechnen?',
    useOurTool: 'Nutzen Sie unser kostenloses Online-{toolName}-Werkzeug.',
    backToGuides: 'Zurück zu Anleitungen',
    articleNotFound: 'Artikel nicht gefunden',
    articleNotFoundDesc: 'Der angeforderte Artikel konnte nicht gefunden werden.',
    invalidArticle: 'Ungültiger Artikel',
    byTeam: 'HSM Kit Team',
    translationNotice: 'Dieser Artikel wird auf Englisch angezeigt. Die Übersetzung folgt in Kürze.',
    searchResults: 'Suchergebnisse',
    articlesCount: 'Artikel',
    previousArticle: '← Previous',
    nextArticle: 'Next →',
    searchResultsLabel: 'Search Results',
    noSearchResultsGuides: "No guides found. Try searching for 'AES' or 'Key'.",
    lastUpdatedLabel: 'Last Updated',
    byTeamLabel: 'By HSM Kit Team',
    
    // Breadcrumb
    home: 'Startseite',
    
    // SEO
    seoTitle: 'Sicherheits-Wissensdatenbank - HSM Kit Anleitungen',
    seoDescription: 'Ausführliche Anleitungen und Tutorials zu Kryptographie, Zahlungssicherheit, Schlüsselverwaltung und HSM-Betrieb.',
    seoKeywords: 'Kryptographie-Anleitung, Zahlungssicherheit-Tutorial, HSM-Dokumentation, Schlüsselverwaltung',

    // FAQ & Usage for SEO
    faqTitle: 'Häufig gestellte Fragen',
    usageTitle: 'So nutzen Sie die Wissensdatenbank',
    faqs: [
      { question: 'Welche Themen decken die Anleitungen ab?', answer: 'Unsere Anleitungen decken Schlüsselverwaltung (TR-31, KCV, Schlüsselaufteilung), Zahlungssicherheit (PIN-Blöcke, DUKPT, CVV/CVC), Verschlüsselungsalgorithmen (AES, DES, RSA, ECC) und HSM-Operationen für Thales, Futurex, Atalla und SafeNet ab.' },
      { question: 'Sind die Anleitungen kostenlos?', answer: 'Ja, alle Anleitungen sind vollständig kostenlos. Keine Registrierung oder Anmeldung erforderlich. Sie wurden vom HSM Kit-Team erstellt, um Entwicklern und Sicherheitsexperten das Verständnis kryptografischer Konzepte zu erleichtern.' },
      { question: 'Kann ich die Anleitungen für Produktionssysteme verwenden?', answer: 'Die Anleitungen sind Bildungsressourcen. Obwohl die Konzepte korrekt sind, konsultieren Sie immer die offizielle Herstellerdokumentation und führen Sie angemessene Sicherheitsprüfungen durch, bevor Sie sie in Produktionsumgebungen implementieren.' },
      { question: 'Wie oft werden die Anleitungen aktualisiert?', answer: 'Wir aktualisieren die Anleitungen regelmäßig, um die neuesten Standards, Algorithmusänderungen und bewährte Verfahren in Kryptographie und Zahlungssicherheit widerzuspiegeln.' },
    ],
    usage: [
      'Durchsuchen Sie Anleitungen nach Kategorie: Schlüsselverwaltung, Zahlungssicherheit, Verschlüsselung oder PKI & Zertifikate.',
      'Verwenden Sie die Suchleiste, um schnell Anleitungen zu bestimmten Themen wie AES, TR-31 oder PIN-Blöcken zu finden.',
      'Jede Anleitung enthält verwandte Tools mit direkten Links zum praktischen Ausprobieren.',
      'Anleitungen sind in mehreren Sprachen verfügbar, einschließlich Deutsch und Englisch.',
    ],
    
    // Tags
    tags: {
      KCV: 'KCV',
      XOR: 'XOR',
      Compliance: 'Compliance',
      'PCI DSS': 'PCI DSS',
      'TR-31': 'TR-31',
      'Key Block': 'Schlüsselblock',
      'ANSI X9.143': 'ANSI X9.143',
      HSM: 'HSM',
      'PIN Block': 'PIN-Block',
      'ISO 9564': 'ISO 9564',
      'Payment Security': 'Zahlungssicherheit',
      DUKPT: 'DUKPT',
      'Key Derivation': 'Schlüsselableitung',
      POS: 'POS',
      ATM: 'ATM',
      CVV: 'CVV',
      CVC: 'CVC',
      'Card Security': 'Kartensicherheit',
      EMV: 'EMV',
    },
  },
};
