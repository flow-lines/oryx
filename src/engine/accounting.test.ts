import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPayrollAccountingPost,
  buildPurchaseOrExpensePost,
  buildSaleAccountingPost,
  computeFinancialStatements,
  computeTrialBalance,
  convertCurrency,
  createBalancedJournalEntry,
  validateJournalLines,
} from './accounting';
import type { Account } from '../types/oryx';

const TEST_ACCOUNTS: Account[] = [
  { id: 'acc-1010', code: '1010', nameAr: 'الصندوق', nameEn: 'Cash', type: 'asset' },
  { id: 'acc-1020', code: '1020', nameAr: 'البنك', nameEn: 'Bank', type: 'asset' },
  { id: 'acc-1100', code: '1100', nameAr: 'الذمم المدينة', nameEn: 'Accounts Receivable', type: 'asset' },
  { id: 'acc-1200', code: '1200', nameAr: 'المخزون', nameEn: 'Inventory', type: 'asset' },
  { id: 'acc-1300', code: '1300', nameAr: 'ضريبة مدخلات', nameEn: 'Input VAT', type: 'asset' },
  { id: 'acc-2000', code: '2000', nameAr: 'الذمم الدائنة', nameEn: 'Accounts Payable', type: 'liability' },
  { id: 'acc-2200', code: '2200', nameAr: 'ضريبة مخرجات', nameEn: 'Output VAT', type: 'liability' },
  { id: 'acc-3000', code: '3000', nameAr: 'رأس المال', nameEn: 'Owner Equity', type: 'equity' },
  { id: 'acc-4000', code: '4000', nameAr: 'الإيرادات', nameEn: 'Revenue', type: 'revenue' },
  { id: 'acc-5000', code: '5000', nameAr: 'تكلفة المبيعات', nameEn: 'COGS', type: 'expense' },
  { id: 'acc-5100', code: '5100', nameAr: 'مصروفات تشغيلية', nameEn: 'Operating Expense', type: 'expense' },
  { id: 'acc-5200', code: '5200', nameAr: 'الرواتب والأجور', nameEn: 'Payroll Expense', type: 'expense' },
];

test('rejects unbalanced journal lines', () => {
  const res = validateJournalLines([
    { accountId: 'acc-1010', debit: 100, credit: 0 },
    { accountId: 'acc-4000', debit: 0, credit: 90 },
  ]);
  assert.equal(res.valid, false);
});

test('automatic sales entry balances debits and credits including VAT and COGS', () => {
  const entry = buildSaleAccountingPost({
    entryNumber: 'JE-1001',
    date: '2026-12-10',
    partyName: 'Al-Noor Trading',
    paymentMethod: 'bank',
    subtotal: 1000,
    taxAmount: 150,
    cogsAmount: 420,
    branchId: 'br-1',
    costCenterId: 'cc-1',
    currency: 'SAR',
    sourceRef: 'INV-1001',
    createdBy: 'Owner',
  });

  const check = validateJournalLines(entry.lines);
  assert.equal(check.valid, true);
  assert.equal(check.totalDebit, 1570);
  assert.equal(check.totalCredit, 1570);
});

test('trial balance and financial statements remain balanced across multiple modules', () => {
  const opening = createBalancedJournalEntry({
    number: 'JE-0001',
    date: '2026-12-01',
    descriptionAr: 'قيد افتتاحي',
    descriptionEn: 'Opening Balance',
    sourceModule: 'opening',
    branchId: 'br-1',
    costCenterId: 'cc-1',
    currency: 'SAR',
    lines: [
      { accountId: 'acc-1020', debit: 50000, credit: 0 },
      { accountId: 'acc-1200', debit: 20000, credit: 0 },
      { accountId: 'acc-3000', debit: 0, credit: 70000 },
    ],
    createdBy: 'Owner',
    synced: true,
  });

  const sale = buildSaleAccountingPost({
    entryNumber: 'JE-0002',
    date: '2026-12-05',
    partyName: 'Client A',
    paymentMethod: 'cash',
    subtotal: 2000,
    taxAmount: 300,
    cogsAmount: 900,
    branchId: 'br-1',
    costCenterId: 'cc-1',
    currency: 'SAR',
    sourceRef: 'INV-20',
    createdBy: 'Cashier',
  });

  const purchase = buildPurchaseOrExpensePost({
    entryNumber: 'JE-0003',
    date: '2026-12-06',
    partyName: 'Supplier B',
    kind: 'expense',
    paymentMethod: 'bank',
    subtotal: 500,
    taxAmount: 75,
    branchId: 'br-1',
    costCenterId: 'cc-1',
    currency: 'SAR',
    sourceRef: 'EXP-10',
    createdBy: 'Accountant',
  });

  const payroll = buildPayrollAccountingPost({
    entryNumber: 'JE-0004',
    date: '2026-12-10',
    periodLabel: 'Dec 2026',
    totalGross: 6000,
    branchId: 'br-1',
    costCenterId: 'cc-1',
    createdBy: 'Accountant',
  });

  const tb = computeTrialBalance(TEST_ACCOUNTS, [opening, sale, purchase, payroll]);
  assert.equal(tb.isBalanced, true);
  assert.equal(tb.sumDebits, tb.sumCredits);

  const fs = computeFinancialStatements(TEST_ACCOUNTS, [opening, sale, purchase, payroll]);
  assert.equal(fs.totalRevenue, 2000);
  assert.equal(fs.totalExpenses, 900 + 500 + 6000);
  assert.equal(fs.netProfit, 2000 - 7400);
  assert.equal(fs.totalAssets, fs.totalLiabilities + fs.totalEquity + fs.netProfit);
});

test('multi-currency conversion converts USD to SAR accurately', () => {
  assert.equal(convertCurrency(100, 'USD', 'SAR'), 375);
  assert.equal(convertCurrency(375, 'SAR', 'USD'), 100);
});
