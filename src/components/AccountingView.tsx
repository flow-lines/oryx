import { useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, Plus } from 'lucide-react';
import { convertCurrency, validateJournalLines, type AccountBalanceRow } from '../engine/accounting';
import type {
  Account,
  CostCenter,
  CurrencyCode,
  JournalEntry,
  Language,
  RoleId,
} from '../types/oryx';

interface AccountingViewProps {
  language: Language;
  t: Record<string, string>;
  accounts: Account[];
  journalEntries: JournalEntry[];
  trialBalance: {
    rows: AccountBalanceRow[];
    sumDebits: number;
    sumCredits: number;
    isBalanced: boolean;
  };
  financialStatements: {
    totalAssets: number;
    totalLiabilities: number;
    totalEquity: number;
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    cashAndBank: number;
  };
  displayCurrency: CurrencyCode;
  onChangeDisplayCurrency: (c: CurrencyCode) => void;
  costCenters: CostCenter[];
  activeRole: RoleId;
  accentHex: string;
  onPostManualEntry: (payload: {
    descriptionAr: string;
    descriptionEn: string;
    currency: CurrencyCode;
    costCenterId: string;
    lines: Array<{ accountId: string; debit: number; credit: number; memo?: string }>;
  }) => void;
}

export function AccountingView({
  language,
  t,
  accounts,
  journalEntries,
  trialBalance,
  financialStatements,
  displayCurrency,
  onChangeDisplayCurrency,
  costCenters,
  activeRole,
  accentHex,
  onPostManualEntry,
}: AccountingViewProps) {
  const isAr = language === 'ar';
  const [tab, setTab] = useState<'trial' | 'journals' | 'coa' | 'statements'>('trial');
  const [desc, setDesc] = useState('');
  const [debitAccount, setDebitAccount] = useState('acc-5100');
  const [creditAccount, setCreditAccount] = useState('acc-1020');
  const [amount, setAmount] = useState(500);
  const [formMsg, setFormMsg] = useState('');

  if (activeRole === 'cashier') {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
        <Lock className="h-8 w-8 text-slate-400" />
        <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
          {isAr ? 'الصلاحية مقيدة لدور الكاشير' : 'Restricted for Cashier Role'}
        </h2>
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          {isAr
            ? 'وفق سياسات الأمان وصلاحيات الأدوار (RBAC)، لا يمكن لحساب الكاشير الاطلاع على دفتر الأستاذ أو تعديل القيود المالية. بدّل الدور من صفحة الأمان والمتجر.'
            : 'Per RBAC policy, the Cashier role cannot access the General Ledger or post manual journal entries. Switch role in Store & Security.'}
        </p>
      </div>
    );
  }

  const fmt = (sarAmount: number) => {
    const val = convertCurrency(sarAmount, 'SAR', displayCurrency);
    return `${val.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${displayCurrency}`;
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormMsg('');
    if (!desc.trim() || amount <= 0 || debitAccount === creditAccount) {
      setFormMsg(
        isAr
          ? 'تأكد من إدخال وصف القيد ومبلغ موجب واختيار حسابين مختلفين.'
          : 'Enter a description, positive amount, and two distinct accounts.',
      );
      return;
    }

    const lines = [
      { accountId: debitAccount, debit: amount, credit: 0, memo: desc.trim() },
      { accountId: creditAccount, debit: 0, credit: amount, memo: desc.trim() },
    ];
    const check = validateJournalLines(lines);
    if (!check.valid) {
      setFormMsg(check.error ?? 'Invalid entry');
      return;
    }

    onPostManualEntry({
      descriptionAr: desc.trim(),
      descriptionEn: desc.trim(),
      currency: 'SAR',
      costCenterId: costCenters[0]?.id ?? 'cc-admin',
      lines,
    });
    setDesc('');
    setFormMsg(isAr ? 'تم ترحيل القيد المتوازن إلى الأستاذ العام.' : 'Balanced entry posted to General Ledger.');
  };

  return (
    <div className="space-y-6">
      {/* Toolbar: Segmented tabs + Multi-currency converter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              ['trial', t.trialBalance],
              ['journals', t.journalEntries],
              ['coa', t.chartOfAccounts],
              ['statements', t.financialSummary],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="display-currency" className="font-medium text-slate-600 dark:text-slate-400">
            {isAr ? 'عملة العرض:' : 'Reporting Currency:'}
          </label>
          <select
            id="display-currency"
            value={displayCurrency}
            onChange={(e) => onChangeDisplayCurrency(e.target.value as CurrencyCode)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="SAR">SAR</option>
            <option value="USD">USD</option>
            <option value="AED">AED</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
      </div>

      {/* Trial Balance Tab */}
      {tab === 'trial' && (
        <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.trialBalance}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'تحقق آلي من معادلة القيد المزدوج لجميع الحركات التشغيلية واليدوية'
                  : 'Real-time double-entry verification across all operational and manual entries'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>{trialBalance.isBalanced ? t.balanced : t.unbalanced}</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                <tr>
                  <th className="px-5 py-3 text-start font-semibold">{isAr ? 'الرمز' : 'Code'}</th>
                  <th className="px-5 py-3 text-start font-semibold">{isAr ? 'الحساب' : 'Account'}</th>
                  <th className="px-5 py-3 text-start font-semibold">{isAr ? 'التصنيف' : 'Type'}</th>
                  <th className="px-5 py-3 text-end font-semibold">{isAr ? 'إجمالي مدين' : 'Debit'}</th>
                  <th className="px-5 py-3 text-end font-semibold">{isAr ? 'إجمالي دائن' : 'Credit'}</th>
                  <th className="px-5 py-3 text-end font-semibold">{isAr ? 'الرصيد الصافي' : 'Net Balance'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {trialBalance.rows.map((r) => (
                  <tr key={r.account.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="font-mono-tabular px-5 py-3 text-slate-500 dark:text-slate-400">
                      {r.account.code}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {isAr ? r.account.nameAr : r.account.nameEn}
                    </td>
                    <td className="px-5 py-3 capitalize text-slate-500 dark:text-slate-400">
                      {r.account.type}
                    </td>
                    <td className="font-mono-tabular px-5 py-3 text-end">{fmt(r.totalDebit)}</td>
                    <td className="font-mono-tabular px-5 py-3 text-end">{fmt(r.totalCredit)}</td>
                    <td className="font-mono-tabular px-5 py-3 text-end font-semibold text-slate-900 dark:text-white">
                      {fmt(r.netBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-white">
                <tr>
                  <td colSpan={3} className="px-5 py-3.5 text-start">
                    {isAr ? 'المجموع الكلي لميزان المراجعة' : 'Trial Balance Totals'}
                  </td>
                  <td className="font-mono-tabular px-5 py-3.5 text-end">{fmt(trialBalance.sumDebits)}</td>
                  <td className="font-mono-tabular px-5 py-3.5 text-end">{fmt(trialBalance.sumCredits)}</td>
                  <td className="px-5 py-3.5 text-end text-emerald-700 dark:text-emerald-400">
                    {trialBalance.isBalanced ? '0.00 DIFF' : 'ERROR'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {/* Journal Entries + Manual Entry Form */}
      {tab === 'journals' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.manualJournal}
            </h3>
            <form onSubmit={handleManualSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="je-desc" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isAr ? 'بيان القيد المحاسبي' : 'Journal Description'}
                </label>
                <input
                  id="je-desc"
                  type="text"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder={isAr ? 'مثال: سداد إيجار المقر الرئيسي' : 'e.g. HQ Office Rent Settlement'}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="je-debit" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isAr ? 'الحساب المدين (Debit)' : 'Debit Account'}
                </label>
                <select
                  id="je-debit"
                  value={debitAccount}
                  onChange={(e) => setDebitAccount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} · {isAr ? a.nameAr : a.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="je-credit" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isAr ? 'الحساب الدائن (Credit)' : 'Credit Account'}
                </label>
                <select
                  id="je-credit"
                  value={creditAccount}
                  onChange={(e) => setCreditAccount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} · {isAr ? a.nameAr : a.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="je-amount" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isAr ? 'المبلغ (SAR)' : 'Amount (SAR)'}
                </label>
                <input
                  id="je-amount"
                  type="number"
                  min={1}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={activeRole === 'operations'}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-opacity disabled:opacity-40"
                style={{ backgroundColor: accentHex }}
              >
                <Plus className="h-4 w-4" />
                <span>{isAr ? 'ترحيل القيد اليومي' : 'Post Journal Entry'}</span>
              </button>

              {formMsg && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {formMsg}
                </div>
              )}
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="border-b border-slate-200 pb-3 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
              {t.journalEntries} ({journalEntries.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {journalEntries.map((je) => (
                <div key={je.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {je.number}
                      </span>{' '}
                      · {isAr ? je.descriptionAr : je.descriptionEn}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {je.date} · {je.sourceModule}
                    </div>
                  </div>
                  <div className="mt-2 space-y-1">
                    {je.lines.map((line, idx) => {
                      const acc = accounts.find((a) => a.id === line.accountId);
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                        >
                          <span>
                            <span className="font-mono-tabular text-slate-400">{acc?.code}</span>{' '}
                            {acc ? (isAr ? acc.nameAr : acc.nameEn) : line.accountId}
                          </span>
                          <span className="font-mono-tabular">
                            {line.debit > 0
                              ? `${isAr ? 'مدين' : 'DR'} ${line.debit.toFixed(2)}`
                              : `${isAr ? 'دائن' : 'CR'} ${line.credit.toFixed(2)}`}{' '}
                            {je.currency}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Chart of Accounts */}
      {tab === 'coa' && (
        <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.chartOfAccounts}
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {accounts.map((acc) => (
              <div key={acc.id} className="flex items-center justify-between px-6 py-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-semibold text-slate-500 dark:text-slate-400">
                    {acc.code}
                  </span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {isAr ? acc.nameAr : acc.nameEn}
                  </span>
                </div>
                <span className="capitalize text-slate-500 dark:text-slate-400">{acc.type}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Financial Statements */}
      {tab === 'statements' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="border-b border-slate-200 pb-3 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
              {isAr ? 'قائمة الدخل التشغيلية' : 'Income Statement'}
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
                <span className="font-mono-tabular font-semibold">{fmt(financialStatements.totalRevenue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{isAr ? 'التكاليف والمصروفات' : 'Total Expenses & COGS'}</span>
                <span className="font-mono-tabular font-semibold">{fmt(financialStatements.totalExpenses)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                <span>{isAr ? 'صافي الربح / الخسارة' : 'Net Income'}</span>
                <span className="font-mono-tabular">{fmt(financialStatements.netProfit)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="border-b border-slate-200 pb-3 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
              {isAr ? 'الميزانية العمومية (المركز المالي)' : 'Balance Sheet Position'}
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{isAr ? 'إجمالي الأصول' : 'Total Assets'}</span>
                <span className="font-mono-tabular font-semibold">{fmt(financialStatements.totalAssets)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{isAr ? 'إجمالي الالتزامات' : 'Total Liabilities'}</span>
                <span className="font-mono-tabular font-semibold">{fmt(financialStatements.totalLiabilities)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{isAr ? 'حقوق الملكية + صافي الربح' : 'Equity + Retained Profit'}</span>
                <span className="font-mono-tabular font-semibold">
                  {fmt(financialStatements.totalEquity + financialStatements.netProfit)}
                </span>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
