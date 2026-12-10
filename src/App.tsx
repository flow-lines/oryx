import { useState } from 'react';
import { AccountingView } from './components/AccountingView';
import { DashboardView } from './components/DashboardView';
import { Header } from './components/Header';
import { IndustryStudioView } from './components/IndustryStudioView';
import { InventoryAndModulesView } from './components/InventoryAndModulesView';
import { MarketplaceAndSettingsView } from './components/MarketplaceAndSettingsView';
import { OperationsPosView } from './components/OperationsPosView';
import { Sidebar } from './components/Sidebar';
import { TRANSLATIONS } from './i18n/translations';
import { useOryxStore } from './store/useOryxStore';
import type { NavSection } from './types/oryx';

export default function App() {
  const {
    state,
    activeIndustry,
    activeCatalog,
    activeOrders,
    trialBalance,
    financialStatements,
    unsyncedCount,
    setLanguage,
    setThemeMode,
    setActiveBranch,
    setDisplayCurrency,
    setActiveRole,
    switchIndustry,
    submitOperationalOrder,
    postManualJournalEntry,
    addCatalogItem,
    runPayrollCycle,
    executeProductionBatch,
    addCustomFieldToActiveIndustry,
    removeCustomFieldFromActiveIndustry,
    createCustomIndustry,
    toggleAddon,
    applyThemePreset,
    updateBrand,
    syncOfflineQueue,
    importStateJson,
    resetDemoData,
  } = useOryxStore();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const t = TRANSLATIONS[state.language];
  const activeBranch = state.branches.find((b) => b.id === state.activeBranchId);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        language={state.language}
        t={t}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        activeIndustry={activeIndustry}
        branches={state.branches}
        activeBranchId={state.activeBranchId}
        onSelectBranch={setActiveBranch}
        activeRole={state.activeRole}
        brand={state.brand}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          language={state.language}
          themeMode={state.themeMode}
          t={t}
          activeSection={activeSection}
          accentHex={state.brand.accentHex}
          unsyncedCount={unsyncedCount}
          onToggleLanguage={() => setLanguage(state.language === 'ar' ? 'en' : 'ar')}
          onToggleTheme={() => setThemeMode(state.themeMode === 'dark' ? 'light' : 'dark')}
          onSyncQueue={syncOfflineQueue}
          onQuickNewOrder={() => setActiveSection('operations')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-8">
          {activeSection === 'dashboard' && (
            <DashboardView
              language={state.language}
              t={t}
              activeIndustry={activeIndustry}
              activeBranch={activeBranch}
              displayCurrency={state.displayCurrency}
              financialStatements={financialStatements}
              trialBalance={trialBalance}
              orders={activeOrders}
              journalEntries={state.journalEntries}
              catalog={activeCatalog}
              accounts={state.accounts}
              accentHex={state.brand.accentHex}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'operations' && (
            <OperationsPosView
              language={state.language}
              t={t}
              activeIndustry={activeIndustry}
              catalog={activeCatalog}
              orders={activeOrders}
              costCenters={state.costCenters}
              taxRate={state.brand.taxRate}
              vatEnabled={state.installedAddons.includes('vat')}
              accentHex={state.brand.accentHex}
              onSubmitOrder={submitOperationalOrder}
            />
          )}

          {activeSection === 'accounting' && (
            <AccountingView
              language={state.language}
              t={t}
              accounts={state.accounts}
              journalEntries={state.journalEntries}
              trialBalance={trialBalance}
              financialStatements={financialStatements}
              displayCurrency={state.displayCurrency}
              onChangeDisplayCurrency={setDisplayCurrency}
              costCenters={state.costCenters}
              activeRole={state.activeRole}
              accentHex={state.brand.accentHex}
              onPostManualEntry={postManualJournalEntry}
            />
          )}

          {activeSection === 'modules' && (
            <InventoryAndModulesView
              language={state.language}
              t={t}
              activeIndustry={activeIndustry}
              catalog={activeCatalog}
              employees={state.employees}
              branches={state.branches}
              costCenters={state.costCenters}
              installedAddons={state.installedAddons}
              accentHex={state.brand.accentHex}
              onAddCatalogItem={addCatalogItem}
              onRunPayroll={runPayrollCycle}
              onExecuteProduction={executeProductionBatch}
            />
          )}

          {activeSection === 'industries' && (
            <IndustryStudioView
              language={state.language}
              t={t}
              industries={state.industries}
              activeIndustry={activeIndustry}
              activeRole={state.activeRole}
              accentHex={state.brand.accentHex}
              onSwitchIndustry={switchIndustry}
              onAddCustomField={addCustomFieldToActiveIndustry}
              onRemoveCustomField={removeCustomFieldFromActiveIndustry}
              onCreateIndustry={createCustomIndustry}
            />
          )}

          {activeSection === 'marketplace' && (
            <MarketplaceAndSettingsView
              language={state.language}
              t={t}
              installedAddons={state.installedAddons}
              brand={state.brand}
              activeRole={state.activeRole}
              auditLogs={state.auditLogs}
              unsyncedCount={unsyncedCount}
              fullState={state}
              onToggleAddon={toggleAddon}
              onApplyThemePreset={applyThemePreset}
              onUpdateBrand={updateBrand}
              onChangeRole={setActiveRole}
              onSyncQueue={syncOfflineQueue}
              onImportJson={importStateJson}
              onResetDemo={resetDemoData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
