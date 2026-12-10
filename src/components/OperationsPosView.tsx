import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { roundMoney } from '../engine/accounting';
import type {
  CatalogItem,
  CostCenter,
  CurrencyCode,
  IndustryProfile,
  Language,
  OperationalOrder,
} from '../types/oryx';

interface OperationsPosViewProps {
  language: Language;
  t: Record<string, string>;
  activeIndustry: IndustryProfile;
  catalog: CatalogItem[];
  orders: OperationalOrder[];
  costCenters: CostCenter[];
  taxRate: number;
  vatEnabled: boolean;
  accentHex: string;
  onSubmitOrder: (payload: {
    type: 'sale' | 'purchase' | 'expense';
    partyName: string;
    paymentMethod: 'cash' | 'bank' | 'credit';
    currency: CurrencyCode;
    costCenterId: string;
    lines: Array<{ itemId: string; qty: number; customUnitPrice?: number }>;
    customValues: Record<string, string | number>;
  }) => void;
}

export function OperationsPosView({
  language,
  t,
  activeIndustry,
  catalog,
  orders,
  costCenters,
  taxRate,
  vatEnabled,
  accentHex,
  onSubmitOrder,
}: OperationsPosViewProps) {
  const isAr = language === 'ar';

  const [orderType, setOrderType] = useState<'sale' | 'purchase' | 'expense'>('sale');
  const [partyName, setPartyName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank' | 'credit'>('bank');
  const [currency, setCurrency] = useState<CurrencyCode>('SAR');
  const [costCenterId, setCostCenterId] = useState(costCenters[0]?.id ?? 'cc-ops');
  const [selectedItemId, setSelectedItemId] = useState(catalog[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [lines, setLines] = useState<Array<{ itemId: string; qty: number }>>(() =>
    catalog[0] ? [{ itemId: catalog[0].id, qty: 1 }] : [],
  );
  const [customValues, setCustomValues] = useState<Record<string, string | number>>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setSelectedItemId(catalog[0]?.id ?? '');
    setLines(catalog[0] ? [{ itemId: catalog[0].id, qty: 1 }] : []);
    const defaults: Record<string, string | number> = {};
    for (const f of activeIndustry.customFields) {
      if (f.type === 'select' && f.options?.[0]) {
        defaults[f.key] = f.options[0];
      }
    }
    setCustomValues(defaults);
    setErrorMsg('');
    setSuccessMsg('');
  }, [activeIndustry.id, catalog, activeIndustry.customFields]);

  const handleAddLine = () => {
    if (!selectedItemId || qty <= 0) return;
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.itemId === selectedItemId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [...prev, { itemId: selectedItemId, qty }];
    });
  };

  const handleRemoveLine = (itemId: string) => {
    setLines((prev) => prev.filter((l) => l.itemId !== itemId));
  };

  const subtotal = roundMoney(
    lines.reduce((sum, l) => {
      const item = catalog.find((c) => c.id === l.itemId);
      const price = orderType === 'purchase' ? item?.costPrice ?? 0 : item?.unitPrice ?? 0;
      return sum + price * l.qty;
    }, 0),
  );
  const effectiveTaxRate = vatEnabled ? taxRate : 0;
  const taxAmount = roundMoney(subtotal * effectiveTaxRate);
  const grandTotal = roundMoney(subtotal + taxAmount);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!partyName.trim()) {
      setErrorMsg(
        isAr ? 'يرجى إدخال اسم العميل أو المورد أو الجهة.' : 'Please enter the customer or vendor name.',
      );
      return;
    }
    if (lines.length === 0) {
      setErrorMsg(
        isAr ? 'يرجى إضافة بند واحد على الأقل للعملية.' : 'Please add at least one line item.',
      );
      return;
    }

    for (const field of activeIndustry.customFields) {
      if (field.required && !String(customValues[field.key] ?? '').trim()) {
        setErrorMsg(
          isAr
            ? `الحقل التخصصي (${field.labelAr}) مطلوب لهذا النشاط.`
            : `Industry field (${field.labelEn}) is required.`,
        );
        return;
      }
    }

    onSubmitOrder({
      type: orderType,
      partyName: partyName.trim(),
      paymentMethod,
      currency,
      costCenterId,
      lines,
      customValues,
    });

    setPartyName('');
    setSuccessMsg(
      isAr
        ? 'تم اعتماد العملية وتحديث المخزون وترحيل القيد المحاسبي آلياً.'
        : 'Operation approved, stock updated, and balanced journal entry auto-posted.',
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left / Main Form: Adaptive Industry Operation Builder */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {t.createOrderTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isAr ? activeIndustry.orderNounAr : activeIndustry.orderNounEn} ·{' '}
              {isAr ? activeIndustry.nameAr : activeIndustry.nameEn}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['sale', 'purchase', 'expense'] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setOrderType(tp)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  orderType === tp
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tp === 'sale'
                  ? t.orderTypeSale
                  : tp === 'purchase'
                  ? t.orderTypePurchase
                  : t.orderTypeExpense}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="op-party-name"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.partyLabel}
              </label>
              <input
                id="op-party-name"
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder={isAr ? 'مثال: شركة المدار التجارية' : 'e.g. Horizon Commercial Co.'}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="op-payment-method"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.paymentMethod}
              </label>
              <select
                id="op-payment-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'bank' | 'credit')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="bank">{t.bank}</option>
                <option value="cash">{t.cash}</option>
                <option value="credit">{t.credit}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="op-currency"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.currency}
              </label>
              <select
                id="op-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="SAR">SAR · ريال سعودي</option>
                <option value="USD">USD · US Dollar</option>
                <option value="AED">AED · درهم إماراتي</option>
                <option value="EUR">EUR · Euro</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="op-cost-center"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {t.costCenter}
              </label>
              <select
                id="op-cost-center"
                value={costCenterId}
                onChange={(e) => setCostCenterId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {costCenters.map((cc) => (
                  <option key={cc.id} value={cc.id}>
                    {isAr ? cc.nameAr : cc.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic Industry-Specific Custom Fields */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="mb-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.industryCustomFields} ({activeIndustry.customFields.length})
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {activeIndustry.customFields.map((field) => (
                <div key={field.id}>
                  <label
                    htmlFor={`cf-${field.key}`}
                    className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    {isAr ? field.labelAr : field.labelEn}
                    {field.required ? ' *' : ''}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      id={`cf-${field.key}`}
                      value={String(customValues[field.key] ?? '')}
                      onChange={(e) =>
                        setCustomValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      {(field.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`cf-${field.key}`}
                      type={field.type === 'number' ? 'number' : 'text'}
                      placeholder={field.type === 'number' ? 'e.g. 18' : isAr ? 'أدخل المواصفات' : 'Enter value'}
                      value={String(customValues[field.key] ?? '')}
                      onChange={(e) =>
                        setCustomValues((prev) => ({
                          ...prev,
                          [field.key]:
                            field.type === 'number' ? Number(e.target.value) : e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Line Items Selector */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <label
                  htmlFor="op-item-select"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.selectCatalogItem}
                </label>
                <select
                  id="op-item-select"
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {catalog.map((item) => (
                    <option key={item.id} value={item.id}>
                      {isAr ? item.nameAr : item.nameEn} ({item.unitPrice} {currency}) ·{' '}
                      {isAr ? `متوفر: ${item.stockQty}` : `Stock: ${item.stockQty}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-24">
                <label
                  htmlFor="op-item-qty"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.qty}
                </label>
                <input
                  id="op-item-qty"
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="font-mono-tabular w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <button
                type="button"
                onClick={handleAddLine}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Plus className="h-4 w-4" />
                <span>{t.addLine}</span>
              </button>
            </div>

            {lines.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 text-start font-semibold">{isAr ? 'البند' : 'Item'}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{t.qty}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{isAr ? 'السعر' : 'Unit'}</th>
                      <th className="px-3 py-2.5 text-end font-semibold">{isAr ? 'المجموع' : 'Total'}</th>
                      <th className="px-3 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {lines.map((l) => {
                      const item = catalog.find((c) => c.id === l.itemId);
                      const unit = orderType === 'purchase' ? item?.costPrice ?? 0 : item?.unitPrice ?? 0;
                      return (
                        <tr key={l.itemId}>
                          <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                            {isAr ? item?.nameAr : item?.nameEn}
                          </td>
                          <td className="font-mono-tabular px-3 py-2.5 text-end">{l.qty}</td>
                          <td className="font-mono-tabular px-3 py-2.5 text-end">{unit.toFixed(2)}</td>
                          <td className="font-mono-tabular px-3 py-2.5 text-end font-semibold">
                            {(unit * l.qty).toFixed(2)}
                          </td>
                          <td className="px-3 py-2.5 text-end">
                            <button
                              type="button"
                              aria-label={`Remove ${item?.nameEn ?? l.itemId}`}
                              onClick={() => handleRemoveLine(l.itemId)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Totals & Submit */}
          <div className="flex flex-col justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex gap-4">
                <span>{t.subtotal}:</span>
                <span className="font-mono-tabular font-semibold">{subtotal.toFixed(2)} {currency}</span>
              </div>
              <div className="flex gap-4">
                <span>{t.vatTax} ({Math.round(effectiveTaxRate * 100)}%):</span>
                <span className="font-mono-tabular font-semibold">{taxAmount.toFixed(2)} {currency}</span>
              </div>
              <div className="flex gap-4 text-sm font-bold text-slate-900 dark:text-white">
                <span>{t.grandTotal}:</span>
                <span className="font-mono-tabular">{grandTotal.toFixed(2)} {currency}</span>
              </div>
            </div>

            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
              style={{ backgroundColor: accentHex }}
            >
              <Check className="h-4 w-4" />
              <span>{t.submitAndPost}</span>
            </button>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              {successMsg}
            </div>
          )}
        </form>
      </section>

      {/* Right Column: Live Operations Log for Active Industry */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {isAr ? `سجل عمليات ${activeIndustry.nameAr}` : `${activeIndustry.nameEn} Operations`}
          </h3>
          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            {orders.length} {isAr ? 'سجل' : 'records'}
          </span>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {orders.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {isAr ? 'لا توجد عمليات مسجلة بعد.' : 'No orders logged yet.'}
            </p>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                      {ord.number}
                    </span>{' '}
                    · {ord.partyName}
                  </div>
                  <div className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                    {ord.total.toFixed(2)} {ord.currency}
                  </div>
                </div>

                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {ord.date} · {ord.type.toUpperCase()} · {ord.paymentMethod.toUpperCase()}
                  {ord.journalEntryId ? (isAr ? ' · مرحّل محاسبياً' : ' · Ledger Posted') : ''}
                </div>

                {Object.keys(ord.customValues).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {Object.entries(ord.customValues).map(([k, v]) => {
                      const def = activeIndustry.customFields.find((f) => f.key === k);
                      if (!v) return null;
                      return (
                        <span key={k}>
                          <span className="text-slate-400">
                            {def ? (isAr ? def.labelAr : def.labelEn) : k}:
                          </span>{' '}
                          {String(v)}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
