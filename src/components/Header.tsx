import { Globe, Menu, Moon, Plus, Sun } from 'lucide-react';
import type { Language, NavSection, ThemeMode } from '../types/oryx';

interface HeaderProps {
  language: Language;
  themeMode: ThemeMode;
  t: Record<string, string>;
  activeSection: NavSection;
  accentHex: string;
  unsyncedCount: number;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onSyncQueue: () => void;
  onQuickNewOrder: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({
  language,
  themeMode,
  t,
  activeSection,
  accentHex,
  unsyncedCount,
  onToggleLanguage,
  onToggleTheme,
  onSyncQueue,
  onQuickNewOrder,
  onOpenMobileMenu,
}: HeaderProps) {
  const sectionTitles: Record<NavSection, string> = {
    dashboard: t.navDashboard,
    operations: t.navOperations,
    accounting: t.navAccounting,
    modules: t.navModules,
    industries: t.navIndustries,
    marketplace: t.navMarketplace,
  };

  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-8 dark:border-slate-800 dark:bg-slate-900">
      {/* Zone 1: Mobile Menu + Single-line Breadcrumb Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-display truncate text-base font-semibold text-slate-900 sm:text-lg dark:text-white">
          {sectionTitles[activeSection]}
        </h1>
      </div>

      {/* Zone 2: Utility text links / controls */}
      <div className="hidden items-center gap-5 text-xs font-medium text-slate-600 md:flex dark:text-slate-300">
        <button
          type="button"
          onClick={onSyncQueue}
          className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white"
        >
          {unsyncedCount > 0
            ? `${t.pendingSync} (${unsyncedCount}) · ${t.syncNow}`
            : `${t.offlineReady} · ${t.syncedAll}`}
        </button>
        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
          |
        </span>
        <button
          type="button"
          onClick={onToggleLanguage}
          className="flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white"
        >
          <Globe className="h-3.5 w-3.5" />
          <span>{t.languageToggle}</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={themeMode === 'dark' ? t.lightMode : t.darkMode}
          className="flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white"
        >
          {themeMode === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span>{t.lightMode}</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span>{t.darkMode}</span>
            </>
          )}
        </button>
      </div>

      {/* Zone 3: Single Primary CTA */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleLanguage}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 md:hidden dark:border-slate-700 dark:text-slate-200"
        >
          {language === 'ar' ? 'EN' : 'AR'}
        </button>
        <button
          type="button"
          onClick={onQuickNewOrder}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 sm:px-4 sm:py-2"
          style={{ backgroundColor: accentHex }}
        >
          <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span>{t.primaryCtaNewOrder}</span>
        </button>
      </div>
    </header>
  );
}
