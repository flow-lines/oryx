import {
  Blocks,
  BookOpen,
  Building2,
  Factory,
  LayoutDashboard,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  X,
} from 'lucide-react';
import type { Branch, BrandConfig, IndustryProfile, Language, NavSection, RoleId } from '../types/oryx';

interface SidebarProps {
  language: Language;
  t: Record<string, string>;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  activeIndustry: IndustryProfile;
  branches: Branch[];
  activeBranchId: string;
  onSelectBranch: (id: string) => void;
  activeRole: RoleId;
  brand: BrandConfig;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  language,
  t,
  activeSection,
  onSelectSection,
  activeIndustry,
  branches,
  activeBranchId,
  onSelectBranch,
  activeRole,
  brand,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'operations', label: t.navOperations, icon: ShoppingBag },
    { id: 'accounting', label: t.navAccounting, icon: BookOpen },
    { id: 'modules', label: t.navModules, icon: Blocks },
    { id: 'industries', label: t.navIndustries, icon: Factory },
    { id: 'marketplace', label: t.navMarketplace, icon: Store },
  ];

  const isAr = language === 'ar';

  const content = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold tracking-wider text-white"
              style={{ backgroundColor: brand.accentHex }}
            >
              {brand.logoText.slice(0, 4)}
            </div>
            <div className="min-w-0">
              <div className="font-display truncate text-base font-bold text-slate-900 dark:text-white">
                {brand.logoText}
              </div>
              <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                {isAr ? brand.organizationNameAr : brand.organizationNameEn}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-y border-slate-200 py-3 dark:border-slate-800">
          <div className="px-2 text-xs text-slate-500 dark:text-slate-400">
            {t.activeIndustry}
          </div>
          <div className="mt-1 truncate px-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isAr ? activeIndustry.nameAr : activeIndustry.nameEn}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 px-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-tabular">{activeIndustry.code}</span>
            <span aria-hidden="true">·</span>
            <span>{isAr ? activeIndustry.categoryAr : activeIndustry.categoryEn}</span>
          </div>
        </div>

        <nav aria-label="Primary" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const disabled = activeRole === 'cashier' && (item.id === 'accounting' || item.id === 'industries' || item.id === 'marketplace');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'text-white'
                    : disabled
                    ? 'text-slate-400 hover:bg-slate-100 dark:text-slate-600 dark:hover:bg-slate-800/60'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
                style={active ? { backgroundColor: brand.accentHex } : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div>
          <label
            htmlFor="sidebar-branch-select"
            className="mb-1.5 flex items-center gap-1.5 px-1 text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>{t.activeBranch}</span>
          </label>
          <select
            id="sidebar-branch-select"
            value={activeBranchId}
            onChange={(e) => onSelectBranch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {branches.map((br) => (
              <option key={br.id} value={br.id}>
                {isAr ? br.nameAr : br.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>FLOW LINES</span>
          </span>
          <span className="font-mono-tabular uppercase">{activeRole}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-e border-slate-200 lg:block dark:border-slate-800">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 border-e border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {content}
          </div>
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={onCloseMobile}
            className="flex-1 bg-slate-950/40"
          />
        </div>
      )}
    </>
  );
}
