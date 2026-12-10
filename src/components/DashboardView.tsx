import { ArrowUpRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { convertCurrency } from '../engine/accounting';
import type {
  Account,
  Branch,
  CatalogItem,
  CurrencyCode,
  IndustryProfile,
  JournalEntry,
  Language,
  NavSection,
  OperationalOrder,
} from '../types/oryx';

interface DashboardViewProps {
  language: Language;
  t: Record<string, string>;
  activeIndustry: IndustryProfile;
  activeBranch?: Branch;
  displayCurrency: CurrencyCode;
  financialStatements: {
    totalAssets: number;
    totalLiabilities: number;
    totalEquity: number;
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    cashAndBank: number;
  };
  trialBalance: {
    sumDebits: number;
    sumCredits: number;
    isBalanced: boolean;
  };
  orders: OperationalOrder[];
  journalEntries: JournalEntry[];
  catalog: CatalogItem[];
  accounts: Account[];
  accentHex: string;
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({
  language,
  t,
  activeIndustry,
  activeBranch,
  displayCurrency,
  financialStatements,
  trialBalance,
  orders,
  journalEntries,
  catalog,
  accentHex,
  onNavigate,
}: DashboardViewProps) {
  const isAr = language === 'ar';

  const fmt = (amountSar: number) => {
    const val = convertCurrency(amountSar, 'SAR', displayCurrency);
    return `${val.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${displayCurrency}`;
  };

  const lowStockCount = catalog.filter(
    (c) => c.kind !== 'service' && c.stockQty <= c.reorderLevel,
  ).length;

  const kpis = [
    {
      label: t.kpiRevenue,
      value: fmt(financialStatements.totalRevenue),
      sub: `${orders.length} ${isAr ? activeIndustry.orderNounAr : activeIndustry.orderNounEn}`,
    },
    {
      label: t.kpiExpenses,
      value: fmt(financialStatements.totalExpenses),
      sub: isAr ? 'التكاليف والمصروفات والرواتب' : 'COGS, Ops & Payroll',
    },
    {
      label: t.kpiNetProfit,
      value: fmt(financialStatements.netProfit),
      sub: isAr ? 'محدّث لحظياً من الأستاذ العام' : 'Live from General Ledger',
    },
    {
      label: t.kpiCashBank,
      value: fmt(financialStatements.cashAndBank),
      sub: `${isAr ? 'الفرع:' : 'Branch:'} ${isAr ? activeBranch?.nameAr : activeBranch?.nameEn}`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Executive Industry Context Banner */}
      <section className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 lg:flex-row lg:items-end dark:border-slate-800">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{isAr ? activeIndustry.categoryAr : activeIndustry.categoryEn}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="font-mono-tabular">{activeIndustry.code}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{activeIndustry.customFields.length} {isAr ? 'حقول تخصصية مفعّلة' : 'active industry fields'}</span>
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white" style={{ textWrap: 'balance' }}>
            {isAr ? activeIndustry.nameAr : activeIndustry.nameEn}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {isAr ? activeIndustry.taglineAr : activeIndustry.taglineEn}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('industries')}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isAr ? 'تبديل النشاط أو تخصيص الحقول' : 'Switch Industry / Customize Schema'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('operations')}
            className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: accentHex }}
          >
            <span>{isAr ? 'إصدار عملية وربطها محاسبياً' : 'Create Operation & Auto-Post'}</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div dir="ltr" className="font-mono-tabular mt-2 text-start text-2xl font-bold text-slate-900 dark:text-white">
              {kpi.value}
            </div>
            <div className="mt-2 truncate text-xs text-slate-500 dark:text-slate-400">
              {kpi.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Trial Balance Integrity + Stock Alert Line */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          {trialBalance.isBalanced ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.trialBalanceStatus}:{' '}
              <span className={trialBalance.isBalanced ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                {trialBalance.isBalanced ? t.balanced : t.unbalanced}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {isAr ? 'إجمالي المدين:' : 'Total Debits:'}{' '}
                <span dir="ltr" className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                  {fmt(trialBalance.sumDebits)}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr ? 'إجمالي الدائن:' : 'Total Credits:'}{' '}
                <span dir="ltr" className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                  {fmt(trialBalance.sumCredits)}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lowStockCount > 0
                  ? isAr
                    ? `${lowStockCount} أصناف قاربت على الحد الأدنى`
                    : `${lowStockCount} items near reorder level`
                  : isAr
                  ? 'حالة المخزون مستقرة'
                  : 'Stock levels healthy'}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('accounting')}
          className="text-xs font-semibold text-slate-700 underline underline-offset-4 hover:text-slate-900 whitespace-nowrap dark:text-slate-300 dark:hover:text-white"
        >
          {isAr ? 'مراجعة ميزان المراجعة والأستاذ العام' : 'Inspect Trial Balance & GL'}
        </button>
      </section>

      {/* Two-Column Operational & Financial Ledger Feed */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Orders */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.recentOrders}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('operations')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              {isAr ? 'عرض الكل' : 'View All'}
            </button>
          </div>
          {orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {isAr
                ? 'لا توجد عمليات مسجلة لهذا النشاط بعد. أنشئ أول عملية الآن.'
                : 'No operations recorded for this industry yet. Create your first one.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.slice(0, 5).map((ord) => (
                <div key={ord.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {ord.number}
                      </span>
                      <span className="truncate">{ord.partyName}</span>
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                      {ord.date} · {ord.paymentMethod.toUpperCase()}
                      {Object.values(ord.customValues).filter(Boolean).length > 0 &&
                        ` · ${Object.values(ord.customValues).filter(Boolean).slice(0, 2).join(' · ')}`}
                    </div>
                  </div>
                  <div dir="ltr" className="font-mono-tabular shrink-0 text-sm font-semibold text-slate-900 dark:text-white">
                    {ord.total.toLocaleString('en-US', { minimumFractionDigits: 2 })} {ord.currency}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Auto-Posted Journal Entries */}
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.recentJournals}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('accounting')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              {isAr ? 'دفتر القيود' : 'Open Ledger'}
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {journalEntries.slice(0, 5).map((je) => {
              const total = je.lines.reduce((s, l) => s + l.debit, 0);
              return (
                <div key={je.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {je.number}
                      </span>
                      <span className="truncate">
                        {isAr ? je.descriptionAr : je.descriptionEn}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {je.date} · {je.sourceModule} · {je.lines.length} {isAr ? 'أسطر قيد' : 'lines'}
                    </div>
                  </div>
                  <div dir="ltr" className="font-mono-tabular shrink-0 text-sm font-semibold text-slate-900 dark:text-white">
                    {total.toLocaleString('en-US', { minimumFractionDigits: 2 })} {je.currency}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
