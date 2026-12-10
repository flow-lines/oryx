import { useRef, useState } from 'react';
import { Check, Download, Lock, RefreshCw, ShieldCheck, Upload } from 'lucide-react';
import { MARKETPLACE_ADDONS, THEME_PRESETS } from '../data/addons';
import type { AuditLogEntry, BrandConfig, Language, RoleId } from '../types/oryx';
import type { OryxState } from '../store/useOryxStore';

interface MarketplaceAndSettingsViewProps {
  language: Language;
  t: Record<string, string>;
  installedAddons: string[];
  brand: BrandConfig;
  activeRole: RoleId;
  auditLogs: AuditLogEntry[];
  unsyncedCount: number;
  fullState: OryxState;
  onToggleAddon: (id: string) => void;
  onApplyThemePreset: (presetId: string) => void;
  onUpdateBrand: (patch: Partial<BrandConfig>) => void;
  onChangeRole: (role: RoleId) => void;
  onSyncQueue: () => void;
  onImportJson: (raw: string) => boolean;
  onResetDemo: () => void;
}

export function MarketplaceAndSettingsView({
  language,
  t,
  installedAddons,
  brand,
  activeRole,
  auditLogs,
  unsyncedCount,
  fullState,
  onToggleAddon,
  onApplyThemePreset,
  onUpdateBrand,
  onChangeRole,
  onSyncQueue,
  onImportJson,
  onResetDemo,
}: MarketplaceAndSettingsViewProps) {
  const isAr = language === 'ar';
  const [tab, setTab] = useState<'addons' | 'themes' | 'security'>('addons');
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(fullState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oryx-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(isAr ? 'تم تصدير النسخة الاحتياطية الكاملة بصيغة JSON.' : 'Exported full JSON backup.');
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    const ok = onImportJson(text);
    setStatusMsg(
      ok
        ? isAr
          ? 'تمت استعادة بيانات المنشأة بنجاح.'
          : 'Workspace data restored from backup.'
        : isAr
        ? 'صيغة ملف النسخة الاحتياطية غير صالحة.'
        : 'Invalid backup JSON file.',
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('addons')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'addons'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.addonsStore}
          </button>
          <button
            type="button"
            onClick={() => setTab('themes')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'themes'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.themesStore}
          </button>
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'security'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.securityAudit}
          </button>
        </div>

        {/* Role Switcher always accessible so user can test RBAC */}
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="rbac-role-select" className="font-medium text-slate-600 dark:text-slate-400">
            {t.activeRole}:
          </label>
          <select
            id="rbac-role-select"
            value={activeRole}
            onChange={(e) => onChangeRole(e.target.value as RoleId)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="owner">{isAr ? 'مالك المنشأة (Owner)' : 'Owner (Full Access)'}</option>
            <option value="accountant">{isAr ? 'محاسب مالي (Accountant)' : 'Accountant'}</option>
            <option value="operations">{isAr ? 'مدير عمليات (Operations)' : 'Operations Manager'}</option>
            <option value="cashier">{isAr ? 'كاشير (Cashier)' : 'Cashier (POS Only)'}</option>
          </select>
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {activeRole === 'cashier' && tab !== 'security' ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <Lock className="h-8 w-8 text-slate-400" />
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'متجر الإضافات وإعدادات الهوية متاحة للإدارة والمالك فقط.' : 'Store & Brand Studio require Owner or Manager permissions.'}
          </p>
        </div>
      ) : null}

      {/* Add-ons Store */}
      {tab === 'addons' && activeRole !== 'cashier' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {MARKETPLACE_ADDONS.map((addon) => {
            const isInstalled = installedAddons.includes(addon.id);
            return (
              <div
                key={addon.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span>{addon.category.toUpperCase()}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{isAr ? addon.priceLabelAr : addon.priceLabelEn}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                    {isAr ? addon.nameAr : addon.nameEn}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isAr ? addon.descriptionAr : addon.descriptionEn}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onToggleAddon(addon.id)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isInstalled
                        ? 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        : 'text-white hover:opacity-90'
                    }`}
                    style={!isInstalled ? { backgroundColor: brand.accentHex } : undefined}
                  >
                    {isInstalled ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>{t.installed} ({t.uninstall})</span>
                      </>
                    ) : (
                      <span>{t.install}</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Themes & White-Label Brand Studio */}
      {tab === 'themes' && activeRole !== 'cashier' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {isAr ? 'تخصيص هوية المنشأة (White-Label)' : 'Organization Brand Identity'}
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="brand-name-ar" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isAr ? 'اسم المنشأة بالعربية' : 'Organization Name (AR)'}
                </label>
                <input
                  id="brand-name-ar"
                  type="text"
                  value={brand.organizationNameAr}
                  onChange={(e) => onUpdateBrand({ organizationNameAr: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="brand-name-en" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isAr ? 'اسم المنشأة بالإنجليزية' : 'Organization Name (EN)'}
                </label>
                <input
                  id="brand-name-en"
                  type="text"
                  value={brand.organizationNameEn}
                  onChange={(e) => onUpdateBrand({ organizationNameEn: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="brand-logo" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {isAr ? 'نص الشعار المختصر' : 'Logo Mark'}
                  </label>
                  <input
                    id="brand-logo"
                    type="text"
                    maxLength={8}
                    value={brand.logoText}
                    onChange={(e) => onUpdateBrand({ logoText: e.target.value.toUpperCase() })}
                    className="font-mono-tabular w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="brand-color" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    {isAr ? 'اللون الأساسي للنظام' : 'Primary Accent'}
                  </label>
                  <input
                    id="brand-color"
                    type="color"
                    value={brand.accentHex}
                    onChange={(e) => onUpdateBrand({ accentHex: e.target.value })}
                    className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 p-1 dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {isAr ? 'متجر الثيمات والمظهر العام' : 'System Theme Presets'}
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {THEME_PRESETS.map((preset) => {
                const active = brand.themePresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {isAr ? preset.nameAr : preset.nameEn}
                        </span>
                        <span
                          className="h-4 w-4 rounded-full border border-slate-200"
                          style={{ backgroundColor: preset.accentHex }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {isAr ? preset.descriptionAr : preset.descriptionEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onApplyThemePreset(preset.id)}
                      className={`mt-4 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        active
                          ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                          : 'text-white'
                      }`}
                      style={!active ? { backgroundColor: preset.accentHex } : undefined}
                    >
                      {active ? t.activeBadge : t.applyTheme}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Security, Offline Sync, Backup & Audit Log */}
      {tab === 'security' && (
        <div className="space-y-6">
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {isAr ? 'العمل دون إنترنت والمزامنة والنسخ الاحتياطي' : 'Offline-First Sync & Backup'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {unsyncedCount > 0
                    ? isAr
                      ? `${unsyncedCount} قيود محلية جاهزة للمزامنة السحابية/الشبكية`
                      : `${unsyncedCount} local entries queued for sync`
                    : t.syncedAll}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onSyncQueue}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t.syncNow}</span>
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t.exportBackup}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => handleImport(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{t.importBackup}</span>
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300 dark:hover:bg-rose-950/30"
              >
                {isAr ? 'إعادة ضبط البيانات' : 'Reset Demo Data'}
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
              {isAr ? 'سجل التدقيق والأمان الشامل (Audit Trail)' : 'Immutable Security Audit Log'}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {auditLogs.slice(0, 20).map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
                  <div>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {isAr ? log.actionAr : log.actionEn}
                    </span>
                    {log.refId && (
                      <span className="font-mono-tabular mx-2 text-slate-500">({log.refId})</span>
                    )}
                  </div>
                  <div className="font-mono-tabular text-slate-500 dark:text-slate-400">
                    {log.actorRole.toUpperCase()} · {log.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
