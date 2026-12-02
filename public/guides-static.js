(() => {
  const root = document.documentElement;
  const body = document.body;
  const themeButton = document.querySelector('[data-guide-theme-toggle]');

  const applyTheme = (theme) => {
    const dark = theme === 'dark';
    body.classList.toggle('dark-mode', dark);
    body.style.backgroundColor = dark ? '#141414' : '#f5f7fa';
    body.style.color = dark ? '#e6e6e6' : '#1f2937';
    root.setAttribute('data-theme', theme);
    root.style.setProperty('--bg-color', dark ? '#141414' : '#f5f7fa');
    if (themeButton) {
      const label = dark ? themeButton.dataset.lightModeLabel : themeButton.dataset.darkModeLabel;
      if (label) {
        themeButton.setAttribute('aria-label', label);
        themeButton.setAttribute('title', label);
      }
    }
  };

  if (themeButton) {
    themeButton.addEventListener('click', () => {
      const nextTheme = body.classList.contains('dark-mode') ? 'light' : 'dark';
      localStorage.setItem('hsmkit-theme', nextTheme);
      applyTheme(nextTheme);
    });
    applyTheme(body.classList.contains('dark-mode') ? 'dark' : 'light');
  }

  const setLanguageMenuOpen = (open) => {
    const languageMenu = document.querySelector('[data-language-menu]');
    const languageTrigger = languageMenu?.querySelector('.header-language-trigger');
    const languagePopup = languageMenu?.querySelector('.header-language-popup');
    if (!languageTrigger || !languagePopup) return;
    languageTrigger.setAttribute('aria-expanded', String(open));
    languagePopup.hidden = !open;
  };

  document.querySelectorAll('a.header-language-option').forEach(option => {
    const url = new URL(option.href);
    url.search = location.search;
    url.hash = location.hash;
    option.href = url.href;
  });

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const languageTrigger = event.target.closest('[data-language-menu] .header-language-trigger');
    if (languageTrigger) {
      setLanguageMenuOpen(languageTrigger.getAttribute('aria-expanded') !== 'true');
    }
  });
  document.addEventListener('keydown', event => {
    if (!(event.target instanceof Element)) return;
    const languageTrigger = event.target.closest('[data-language-menu] .header-language-trigger');
    if (languageTrigger && event.key === 'ArrowDown') {
      event.preventDefault();
      setLanguageMenuOpen(true);
      document.querySelector('[data-language-menu] .header-language-option')?.focus();
    }
    if (event.key === 'Escape') {
      setLanguageMenuOpen(false);
      document.querySelector('[data-language-menu] .header-language-trigger')?.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    const languageMenu = document.querySelector('[data-language-menu]');
    if (languageMenu && !languageMenu.contains(event.target)) setLanguageMenuOpen(false);
  });

  const searchInput = document.querySelector('.guides-search-input input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim().toLowerCase();
      const walkthroughs = document.querySelector('[data-guide-walkthroughs]');
      if (walkthroughs) walkthroughs.hidden = Boolean(query);
      document.querySelectorAll('[data-guide-card]').forEach((card) => {
        const haystack = (card.getAttribute('data-guide-search') || '').toLowerCase();
        card.hidden = Boolean(query) && !haystack.includes(query);
      });
      document.querySelectorAll('[data-guide-section]').forEach((section) => {
        const cards = [...section.querySelectorAll('[data-guide-card]')];
        section.hidden = Boolean(query) && cards.length > 0 && cards.every((card) => card.hidden);
      });
    });
  }
})();
