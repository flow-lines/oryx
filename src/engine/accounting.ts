import type { Account, CurrencyCode, JournalEntry, JournalLine } from '../types/oryx';

export const CURRENCY_RATES_TO_SAR: Record<CurrencyCode, number> = {
  SAR: 1,
  USD: 3.75,
  AED: 1.021,
  EUR: 4.08,
};

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
): number {
  if (from === to) return roundMoney(amount);
  const inSar = amount * CURRENCY_RATES_TO_SAR[from];
  return roundMoney(inSar / CURRENCY_RATES_TO_SAR[to]);
}

export function validateJournalLines(lines: JournalLine[]): {
  valid: boolean;
  totalDebit: number;
  totalCredit: number;
  error?: string;
} {
  if (!lines || lines.length < 2) {
    return {
      valid: false,
      totalDebit: 0,
      totalCredit: 0,
      error: 'Journal entry requires at least two lines.',
    };
  }

  let totalDebit = 0;
  let totalCredit = 0;

  for (const line of lines) {
    if (line.debit < 0 || line.credit < 0) {
      return {
        valid: false,
        totalDebit: 0,
        totalCredit: 0,
        error: 'Debit and credit amounts must be non-negative.',
      };
    }
    if (line.debit === 0 && line.credit === 0) {
      return {
        valid: false,
        totalDebit: 0,
        totalCredit: 0,
        error: 'Journal line cannot have both zero debit and zero credit.',
      };
    }
    if (line.debit > 0 && line.credit > 0) {
      return {
        valid: false,
        totalDebit: 0,
        totalCredit: 0,
        error: 'A single journal line cannot carry both debit and credit.',
      };
    }
    totalDebit = roundMoney(totalDebit + line.debit);
    totalCredit = roundMoney(totalCredit + line.credit);
  }

  if (Math.abs(totalDebit - totalCredit) > 0.009) {
    return {
      valid: false,
      totalDebit,
      totalCredit,
      error: `Unbalanced entry: debit (${totalDebit}) !== credit (${totalCredit}).`,
    };
  }

  return { valid: true, totalDebit, totalCredit };
}

export function createBalancedJournalEntry(
  input: Omit<JournalEntry, 'id' | 'exchangeRate'> & { id?: string },
): JournalEntry {
  const check = validateJournalLines(input.lines);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid journal entry');
  }
  const rate = CURRENCY_RATES_TO_SAR[input.currency];
  return {
    ...input,
    id: input.id ?? `je-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    exchangeRate: rate,
  };
}

export interface AccountBalanceRow {
  account: Account;
  totalDebit: number;
  totalCredit: number;
  netBalance: number; // positive means normal balance for the account type
}

export function computeTrialBalance(
  accounts: Account[],
  entries: JournalEntry[],
): {
  rows: AccountBalanceRow[];
  sumDebits: number;
  sumCredits: number;
  isBalanced: boolean;
} {
  const debitMap = new Map<string, number>();
  const creditMap = new Map<string, number>();

  for (const entry of entries) {
    const rate = entry.exchangeRate || CURRENCY_RATES_TO_SAR[entry.currency] || 1;
    for (const line of entry.lines) {
      const d = roundMoney(line.debit * rate);
      const c = roundMoney(line.credit * rate);
      debitMap.set(line.accountId, roundMoney((debitMap.get(line.accountId) ?? 0) + d));
      creditMap.set(line.accountId, roundMoney((creditMap.get(line.accountId) ?? 0) + c));
    }
  }

  let sumDebits = 0;
  let sumCredits = 0;

  const rows: AccountBalanceRow[] = accounts.map((account) => {
    const totalDebit = debitMap.get(account.id) ?? 0;
    const totalCredit = creditMap.get(account.id) ?? 0;
    sumDebits = roundMoney(sumDebits + totalDebit);
    sumCredits = roundMoney(sumCredits + totalCredit);

    const isDebitNormal = account.type === 'asset' || account.type === 'expense';
    const netBalance = isDebitNormal
      ? roundMoney(totalDebit - totalCredit)
      : roundMoney(totalCredit - totalDebit);

    return {
      account,
      totalDebit,
      totalCredit,
      netBalance,
    };
  });

  return {
    rows,
    sumDebits,
    sumCredits,
    isBalanced: Math.abs(sumDebits - sumCredits) < 0.02,
  };
}

export function computeFinancialStatements(
  accounts: Account[],
  entries: JournalEntry[],
): {
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  cashAndBank: number;
} {
  const tb = computeTrialBalance(accounts, entries);
  let totalAssets = 0;
  let totalLiabilities = 0;
  let totalEquity = 0;
  let totalRevenue = 0;
  let totalExpenses = 0;
  let cashAndBank = 0;

  for (const row of tb.rows) {
    switch (row.account.type) {
      case 'asset':
        totalAssets = roundMoney(totalAssets + row.netBalance);
        if (row.account.code === '1010' || row.account.code === '1020') {
          cashAndBank = roundMoney(cashAndBank + row.netBalance);
        }
        break;
      case 'liability':
        totalLiabilities = roundMoney(totalLiabilities + row.netBalance);
        break;
      case 'equity':
        totalEquity = roundMoney(totalEquity + row.netBalance);
        break;
      case 'revenue':
        totalRevenue = roundMoney(totalRevenue + row.netBalance);
        break;
      case 'expense':
        totalExpenses = roundMoney(totalExpenses + row.netBalance);
        break;
    }
  }

  const netProfit = roundMoney(totalRevenue - totalExpenses);

  return {
    totalAssets,
    totalLiabilities,
    totalEquity,
    totalRevenue,
    totalExpenses,
    netProfit,
    cashAndBank,
  };
}

export function buildSaleAccountingPost(params: {
  entryNumber: string;
  date: string;
  partyName: string;
  paymentMethod: 'cash' | 'bank' | 'credit';
  subtotal: number;
  taxAmount: number;
  cogsAmount: number;
  branchId: string;
  costCenterId: string;
  currency: CurrencyCode;
  sourceRef: string;
  createdBy: string;
}): JournalEntry {
  const total = roundMoney(params.subtotal + params.taxAmount);
  const settlementAccount =
    params.paymentMethod === 'cash'
      ? 'acc-1010'
      : params.paymentMethod === 'bank'
      ? 'acc-1020'
      : 'acc-1100';

  const lines: JournalLine[] = [
    { accountId: settlementAccount, debit: total, credit: 0, memo: params.partyName },
    { accountId: 'acc-4000', debit: 0, credit: roundMoney(params.subtotal), memo: 'Sales Revenue' },
  ];

  if (params.taxAmount > 0) {
    lines.push({
      accountId: 'acc-2200',
      debit: 0,
      credit: roundMoney(params.taxAmount),
      memo: 'Output VAT',
    });
  }

  if (params.cogsAmount > 0) {
    lines.push({
      accountId: 'acc-5000',
      debit: roundMoney(params.cogsAmount),
      credit: 0,
      memo: 'Cost of Goods Sold',
    });
    lines.push({
      accountId: 'acc-1200',
      debit: 0,
      credit: roundMoney(params.cogsAmount),
      memo: 'Inventory Reduction',
    });
  }

  return createBalancedJournalEntry({
    number: params.entryNumber,
    date: params.date,
    descriptionAr: `قيد مبيعات آلي — ${params.partyName} (${params.sourceRef})`,
    descriptionEn: `Auto Sales Posting — ${params.partyName} (${params.sourceRef})`,
    sourceModule: 'sales',
    sourceRef: params.sourceRef,
    branchId: params.branchId,
    costCenterId: params.costCenterId,
    currency: params.currency,
    lines,
    createdBy: params.createdBy,
    synced: false,
  });
}

export function buildPurchaseOrExpensePost(params: {
  entryNumber: string;
  date: string;
  partyName: string;
  kind: 'purchase' | 'expense';
  paymentMethod: 'cash' | 'bank' | 'credit';
  subtotal: number;
  taxAmount: number;
  branchId: string;
  costCenterId: string;
  currency: CurrencyCode;
  sourceRef: string;
  createdBy: string;
}): JournalEntry {
  const total = roundMoney(params.subtotal + params.taxAmount);
  const creditAccount =
    params.paymentMethod === 'cash'
      ? 'acc-1010'
      : params.paymentMethod === 'bank'
      ? 'acc-1020'
      : 'acc-2000';

  const debitTarget = params.kind === 'purchase' ? 'acc-1200' : 'acc-5100';

  const lines: JournalLine[] = [
    {
      accountId: debitTarget,
      debit: roundMoney(params.subtotal),
      credit: 0,
      memo: params.kind === 'purchase' ? 'Inventory Purchase' : 'Operating Expense',
    },
  ];

  if (params.taxAmount > 0) {
    lines.push({
      accountId: 'acc-1300',
      debit: roundMoney(params.taxAmount),
      credit: 0,
      memo: 'Input VAT Recoverable',
    });
  }

  lines.push({
    accountId: creditAccount,
    debit: 0,
    credit: total,
    memo: params.partyName,
  });

  return createBalancedJournalEntry({
    number: params.entryNumber,
    date: params.date,
    descriptionAr:
      params.kind === 'purchase'
        ? `قيد مشتريات مخزون آلي — ${params.partyName}`
        : `قيد مصروف تشغيلي آلي — ${params.partyName}`,
    descriptionEn:
      params.kind === 'purchase'
        ? `Auto Inventory Purchase — ${params.partyName}`
        : `Auto Operating Expense — ${params.partyName}`,
    sourceModule: params.kind,
    sourceRef: params.sourceRef,
    branchId: params.branchId,
    costCenterId: params.costCenterId,
    currency: params.currency,
    lines,
    createdBy: params.createdBy,
    synced: false,
  });
}

export function buildPayrollAccountingPost(params: {
  entryNumber: string;
  date: string;
  periodLabel: string;
  totalGross: number;
  branchId: string;
  costCenterId: string;
  createdBy: string;
}): JournalEntry {
  const total = roundMoney(params.totalGross);
  return createBalancedJournalEntry({
    number: params.entryNumber,
    date: params.date,
    descriptionAr: `قيد مسير رواتب آلي — ${params.periodLabel}`,
    descriptionEn: `Auto Payroll Run — ${params.periodLabel}`,
    sourceModule: 'payroll',
    sourceRef: params.periodLabel,
    branchId: params.branchId,
    costCenterId: params.costCenterId,
    currency: 'SAR',
    lines: [
      { accountId: 'acc-5200', debit: total, credit: 0, memo: 'Salaries & Wages' },
      { accountId: 'acc-1020', debit: 0, credit: total, memo: 'Bank Disbursement' },
    ],
    createdBy: params.createdBy,
    synced: false,
  });
}
