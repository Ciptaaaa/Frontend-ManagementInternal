import { useEffect, useState } from 'react';
import {
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../atoms/BrandLogo';
import { InitialsAvatar } from '../atoms/InitialsAvatar';
import { LanguageSwitcher } from '../molecules/LanguageSwitcher';
import { ThemeSwitcher } from '../molecules/ThemeSwitcher';
import { NavigationRail } from '../organisms/NavigationRail';

export function AppShellTemplate() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileDrawerOpen]);

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div
      className="min-h-dvh flex flex-col lg:flex-row"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-md focus:font-bold"
        style={{ backgroundColor: 'var(--brand-primary)', color: 'var(--brand-on-primary)' }}
      >
        {t('common.skipToMain')}
      </a>

      {/* Mobile & Tablet Header */}
      <header
        className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-2.5 border-b"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-expanded={mobileDrawerOpen}
            aria-controls="mobile-navigation-sheet"
            aria-label={t('common.menu')}
            className="size-11 shrink-0 inline-flex items-center justify-center rounded-md border text-sm font-semibold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-muted)',
              color: 'var(--text-primary)',
            }}
          >
            <Menu className="size-4" aria-hidden="true" />
          </button>
          <Link to="/" className="min-w-0">
            <BrandLogo size="sm" title={t('common.appName')} />
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </header>

      {/* Mobile Navigation Sheet */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-black/60"
          role="dialog"
          aria-modal="true"
          aria-label={t('common.menu')}
          id="mobile-navigation-sheet"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div
            className="w-80 max-w-xs h-full overflow-y-auto p-4 flex flex-col justify-between border-r shadow-lg"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div>
              <div
                className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-dashed"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <BrandLogo
                  size="sm"
                  title={t('common.appName')}
                  subtitle={t('common.appSubtitle')}
                />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label={t('common.close')}
                  className="size-11 shrink-0 inline-flex items-center justify-center rounded-md border text-xs font-semibold"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-muted)',
                  }}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              <NavigationRail isAdmin={Boolean(isAdmin)} collapsed={false} />
            </div>

            <div
              className="pt-4 mt-6 border-t border-dashed space-y-3"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <InitialsAvatar name={user?.name} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate">{user?.name}</div>
                    <div
                      className="text-xs font-mono truncate"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {user?.role}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <LanguageSwitcher />
                  <ThemeSwitcher />
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="w-full min-h-11 px-3 py-2 rounded-md border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                style={{
                  borderColor: 'var(--status-rejected-border)',
                  backgroundColor: 'var(--status-rejected-bg)',
                  color: 'var(--status-rejected-text)',
                }}
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span>{t('common.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Sidebar"
        className={`hidden lg:flex lg:flex-col lg:justify-between lg:shrink-0 border-r transition-all ${
          collapsed ? 'lg:w-20' : 'lg:w-72'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div className="p-4">
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between gap-3'
            } pb-3.5 mb-4 border-b border-dashed`}
            style={{ borderColor: 'var(--border-strong)' }}
          >
            {!collapsed && (
              <Link to="/" className="min-w-0 flex-1">
                <BrandLogo
                  size="sm"
                  title={t('common.appName')}
                  subtitle={t('common.appSubtitle')}
                />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-expanded={!collapsed}
              aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              title={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
              className="size-11 shrink-0 inline-flex items-center justify-center rounded-md border text-xs font-mono font-bold transition-colors"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-muted)',
                color: 'var(--text-primary)',
              }}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <NavigationRail isAdmin={Boolean(isAdmin)} collapsed={collapsed} />
        </div>

        <div
          className="p-4 border-t border-dashed space-y-3"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div
            className={`flex items-center gap-2 ${
              collapsed ? 'flex-col justify-center' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <InitialsAvatar name={user?.name} />
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm truncate">{user?.name}</div>
                  <div
                    className="text-xs font-mono truncate"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {user?.role}
                  </div>
                </div>
              )}
            </div>

            <div className={`flex items-center gap-1.5 shrink-0 ${collapsed ? 'flex-col' : ''}`}>
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title={collapsed ? t('common.logout') : undefined}
            aria-label={t('common.logout')}
            className="w-full min-h-11 px-3 py-2 rounded-md border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            style={{
              borderColor: 'var(--status-rejected-border)',
              backgroundColor: 'var(--status-rejected-bg)',
              color: 'var(--status-rejected-text)',
            }}
          >
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>{t('common.logout')}</span>}
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {user?.must_change_password && (
          <div
            className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--accent-tint)',
              color: 'var(--accent-tint-text)',
              borderColor: 'var(--accent-stamp)',
            }}
            role="alert"
          >
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="size-5 shrink-0" aria-hidden="true" />
              <p className="text-sm font-semibold">{t('nav.mustChangeBanner')}</p>
            </div>
            <Link
              to="/account"
              className="min-h-11 inline-flex items-center px-3 py-1.5 rounded-md text-xs font-bold border"
              style={{
                backgroundColor: 'var(--accent-stamp)',
                color: 'var(--accent-on-stamp)',
                borderColor: 'var(--accent-stamp)',
              }}
            >
              {t('nav.mustChangeCta')}
            </Link>
          </div>
        )}

        <main id="main-workspace" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>

        <footer
          className="px-4 sm:px-8 py-4 border-t text-xs flex flex-wrap items-center justify-between gap-2"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>{t('common.systemFooter')}</span>
          <span className="font-mono">{t('common.timezoneFooter')}</span>
        </footer>
      </div>
    </div>
  );
}
