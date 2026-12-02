import React, { useEffect, useId, useRef, useState } from 'react';
import { CheckOutlined, GlobalOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { Language } from '../../locales';

export interface HeaderLanguageOption {
  value: Language;
  label: string;
}

interface HeaderLanguageMenuProps {
  language: Language;
  options: HeaderLanguageOption[];
  getHref: (language: Language) => string;
  onSelect?: (language: Language) => void;
  className?: string;
}

const HeaderLanguageMenu: React.FC<HeaderLanguageMenuProps> = ({
  language,
  options,
  getHref,
  onSelect,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const selected = options.find(option => option.value === language) || options[0];

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        containerRef.current?.querySelector<HTMLButtonElement>('.header-language-trigger')?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={`header-language-menu header-language-switcher ${className}`.trim()}
      data-language-menu
    >
      <button
        type="button"
        className="header-language-trigger"
        aria-label="Language"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(current => !current)}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => containerRef.current
              ?.querySelector<HTMLAnchorElement>('.header-language-option')?.focus());
          }
        }}
      >
        <span className="header-language-value">{selected.label}</span>
        <GlobalOutlined className="header-language-icon" aria-hidden="true" />
      </button>
      <div id={menuId} className="header-language-popup" role="menu" hidden={!open}>
        {options.map(option => (
          <Link
            key={option.value}
            to={getHref(option.value)}
            className="header-language-option"
            role="menuitemradio"
            aria-checked={option.value === language}
            hrefLang={option.value}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              onSelect?.(option.value);
              setOpen(false);
            }}
          >
            <span>{option.label}</span>
            {option.value === language && <CheckOutlined aria-hidden="true" />}
          </Link>
        ))}
      </div>
    </div>
  );
};

export default HeaderLanguageMenu;
