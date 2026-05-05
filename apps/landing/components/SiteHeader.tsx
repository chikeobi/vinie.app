'use client';

import { useState } from 'react';

type NavLink = {
  href: string;
  label: string;
};

type ActionLink = {
  href: string;
  label: string;
};

type SiteHeaderProps = {
  navLinks: NavLink[];
  actionLinks: ActionLink[];
};

export function SiteHeader({ navLinks, actionLinks }: SiteHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);

  const closeMenu = () => setIsOpen(false);

  return (
    <header className="main-header">
      <nav className="nav-container">
        <a href="/" className="logo" onClick={closeMenu}>
          <span className="logo-icon">V</span>
          <span className="logo-text">VINIE</span>
        </a>

        <div className={`nav-links${isOpen ? ' open' : ''}`} id="nav-links">
          {navLinks.map((link) => (
            <a key={link.href} href={link.href} className="nav-link" onClick={closeMenu}>
              {link.label}
            </a>
          ))}

          {actionLinks.map((link) => (
            <a key={link.href + link.label} href={link.href} className="nav-auth-button" onClick={closeMenu}>
              <span className="nav-auth-label">{link.label}</span>
            </a>
          ))}
        </div>

        <button
          className={`nav-toggle${isOpen ? ' open' : ''}`}
          id="nav-toggle"
          aria-label="Toggle navigation"
          aria-expanded={isOpen}
          type="button"
          onClick={() => setIsOpen((open) => !open)}
        >
          <span className="hamburger" />
        </button>
      </nav>
    </header>
  );
}
