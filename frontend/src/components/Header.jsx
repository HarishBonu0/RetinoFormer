import React, { useState, useEffect } from 'react';
import { Eye, Menu, X, HelpCircle, User, LogIn, LogOut, History } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';
import { Link, useRoute } from '../router';
import LanguageSelector from './LanguageSelector';
import './Header.css';

export default function Header() {
  const { t } = useLanguage();
  const { setShowHelp, setShowMobileNav, state } = useAppState();
  const { user, profile, isLoggedIn, openLogin, logout } = useAuth();
  const currentRoute = useRoute();
  const [scrolled, setScrolled] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  useEffect(() => {
    function handleScroll() { setScrolled(window.scrollY > 16); }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    if (!showUserDropdown) return;
    const close = () => setShowUserDropdown(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [showUserDropdown]);

  const navLinks = [
    { path: '#/', label: t('nav.home') },
    { path: '#/analyze', label: t('nav.analyze') },
    { path: '#/history', label: t('nav.history') || 'Scan Records' },
    { path: '#/learn', label: t('nav.learn') },
    { path: '#/about', label: t('nav.about') },
  ];

  return (
    <header className={`header ${scrolled ? 'header-scrolled' : ''}`}>
      <div className="header-inner container">
        <Link to="/" className="header-brand">
          <div className="header-logo">
            <Eye size={20} strokeWidth={2} />
          </div>
          <span className="header-title">RetinaFormer</span>
        </Link>

        <nav className="header-nav" role="navigation" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path.replace('#', '')}
              className={`header-nav-link ${currentRoute === link.path ? 'header-nav-link-active' : ''}`}
            >
              {link.label}
              {currentRoute === link.path && <span className="header-nav-indicator" />}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          {/* User Profile / Sign In Pill */}
          {isLoggedIn ? (
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                className="btn btn-sm"
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(6, 214, 160, 0.12)',
                  border: '1px solid rgba(6, 214, 160, 0.35)',
                  color: 'var(--accent-primary)',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: 'var(--accent-primary)',
                    color: '#0F172A',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '10px',
                  }}
                >
                  {(profile?.full_name || user.email)?.[0]?.toUpperCase() || 'U'}
                </div>
                <span style={{ maxWidth: '90px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {profile?.full_name || user.email?.split('@')[0]}
                </span>
              </button>

              {showUserDropdown && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    background: 'var(--glass-bg-heavy, #0F172A)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    border: '1px solid var(--glass-border, rgba(255,255,255,0.12))',
                    borderRadius: '14px',
                    padding: '8px',
                    minWidth: '200px',
                    boxShadow: '0 16px 36px rgba(0,0,0,0.45)',
                    zIndex: 1000,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--border-subtle, rgba(255,255,255,0.08))', fontSize: '11px', color: 'var(--text-muted)' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden' }}>{user.email}</div>
                    <div style={{ color: 'var(--accent-primary)', fontWeight: 600, textTransform: 'capitalize', marginTop: '2px' }}>
                      Role: {profile?.role || 'Patient'}
                    </div>
                  </div>
                  <Link
                    to="/history"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowUserDropdown(false)}
                    style={{ justifyContent: 'flex-start', fontSize: '12px', gap: '8px', padding: '6px 10px' }}
                  >
                    <History size={14} /> My Medical Scans
                  </Link>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => { setShowUserDropdown(false); logout(); }}
                    style={{ justifyContent: 'flex-start', fontSize: '12px', gap: '8px', padding: '6px 10px', color: '#EF4444' }}
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              className="btn btn-primary btn-sm"
              onClick={openLogin}
              style={{
                fontSize: '12px',
                padding: '5px 12px',
                height: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontWeight: 600,
              }}
            >
              <LogIn size={13} />
              <span>Sign In</span>
            </button>
          )}

          <LanguageSelector />
          <button className="btn btn-ghost btn-icon header-help-btn" onClick={() => setShowHelp(true)} aria-label={t('nav.help')}>
            <HelpCircle size={18} />
          </button>
          <button className="btn btn-ghost btn-icon header-menu-btn" onClick={() => setShowMobileNav(true)} aria-label={t('nav.menu')}>
            <Menu size={20} />
          </button>
        </div>
      </div>

      {state.showMobileNav && (
        <div className="mobile-nav-overlay" onClick={() => setShowMobileNav(false)}>
          <nav className="mobile-nav" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-nav-header">
              <Link to="/" className="header-brand" onClick={() => setShowMobileNav(false)}>
                <div className="header-logo"><Eye size={20} strokeWidth={2} /></div>
                <span className="header-title">RetinaFormer</span>
              </Link>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowMobileNav(false)} aria-label={t('nav.close')}>
                <X size={20} />
              </button>
            </div>
            <div className="mobile-nav-links">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path.replace('#', '')}
                  className={`mobile-nav-link ${currentRoute === link.path ? 'mobile-nav-link-active' : ''}`}
                  onClick={() => setShowMobileNav(false)}
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="mobile-nav-footer">
              <LanguageSelector expanded />
              <button className="btn btn-secondary mobile-nav-help-btn" onClick={() => { setShowMobileNav(false); setShowHelp(true); }}>
                <HelpCircle size={16} /> {t('nav.help')}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
