import { useState, type FormEvent } from 'react';
import { Factory, PackagePlus, Users, Building2 } from 'lucide-react';
import type {
  Branch,
  CatalogItem,
  CostCenter,
  Employee,
  IndustryProfile,
  Language,
} from '../types/oryx';

interface InventoryAndModulesViewProps {
  language: Language;
  t: Record<string, string>;
  activeIndustry: IndustryProfile;
  catalog: CatalogItem[];
  employees: Employee[];
  branches: Branch[];
  costCenters: CostCenter[];
  installedAddons: string[];
  accentHex: string;
  onAddCatalogItem: (item: Omit<CatalogItem, 'id'>) => void;
  onRunPayroll: (periodLabel: string) => void;
  onExecuteProduction: (payload: {
    finishedItemId: string;
    rawMaterialId: string;
    finishedQty: number;
    rawQty: number;
    laborOverhead: number;
  }) => void;
}

export function InventoryAndModulesView({
  language,
  t,
  activeIndustry,
  catalog,
  employees,
  branches,
  costCenters,
  installedAddons,
  accentHex,
  onAddCatalogItem,
  onRunPayroll,
  onExecuteProduction,
}: InventoryAndModulesViewProps) {
  const isAr = language === 'ar';
  const [tab, setTab] = useState<'inventory' | 'production' | 'hr' | 'branches'>('inventory');

  // Add item form
  const [sku, setSku] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [kind, setKind] = useState<'product' | 'material' | 'service'>('product');
  const [unitPrice, setUnitPrice] = useState(150);
  const [costPrice, setCostPrice] = useState(80);
  const [stockQty, setStockQty] = useState(25);
  const [notice, setNotice] = useState('');

  // Production batch form
  const products = catalog.filter((c) => c.kind === 'product');
  const materials = catalog.filter((c) => c.kind === 'material');
  const [finishedId, setFinishedId] = useState(products[0]?.id ?? catalog[0]?.id ?? '');
  const [rawId, setRawId] = useState(materials[0]?.id ?? catalog[0]?.id ?? '');
  const [finishedQty, setFinishedQty] = useState(10);
  const [rawQty, setRawQty] = useState(5);
  const [overhead, setOverhead] = useState(250);

  // Payroll
  const [payrollPeriod, setPayrollPeriod] = useState('2026-12');

  const handleAddItem = (e: FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !nameAr.trim()) return;
    onAddCatalogItem({
      sku: sku.trim(),
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim() || nameAr.trim(),
      kind,
      unitPrice,
      costPrice,
      stockQty,
      reorderLevel: 5,
      unitAr: 'وحدة',
      unitEn: 'Unit',
      attributes: {},
    });
    setSku('');
    setNameAr('');
    setNameEn('');
    setNotice(isAr ? 'تمت إضافة الصنف إلى مستودع النشاط.' : 'Item added to warehouse catalog.');
  };

  const handleBatchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!finishedId || !rawId) return;
    onExecuteProduction({
      finishedItemId: finishedId,
      rawMaterialId: rawId,
      finishedQty,
      rawQty,
      laborOverhead: overhead,
    });
    setNotice(
      isAr
        ? 'تم تنفيذ أمر التصنيع وتحديث أرصدة الخامات والمنتج التام وترحيل التكلفة.'
        : 'Production batch completed, stock updated, and manufacturing overhead posted.',
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        <button
          type="button"
          onClick={() => { setTab('inventory'); setNotice(''); }}
          className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
            tab === 'inventory'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {isAr ? 'المخزون والمستودعات' : 'Inventory & Warehouses'}
        </button>

        {installedAddons.includes('production') && (
          <button
            type="button"
            onClick={() => { setTab('production'); setNotice(''); }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'production'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isAr ? 'التصنيع والإنتاج (BOM)' : 'Manufacturing & BOM'}
          </button>
        )}

        {installedAddons.includes('hr') && (
          <button
            type="button"
            onClick={() => { setTab('hr'); setNotice(''); }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'hr'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isAr ? 'الموارد البشرية والرواتب' : 'HR & Payroll'}
          </button>
        )}

        {installedAddons.includes('branches') && (
          <button
            type="button"
            onClick={() => { setTab('branches'); setNotice(''); }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
              tab === 'branches'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isAr ? 'الفروع ومراكز التكلفة' : 'Branches & Cost Centers'}
          </button>
        )}
      </div>

      {notice && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {tab === 'inventory' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <PackagePlus className="h-4 w-4" />
              <span>{t.addInventoryItem}</span>
            </div>
            <form onSubmit={handleAddItem} className="mt-4 space-y-3">
              <input
                type="text"
                placeholder={isAr ? 'رمز SKU / باركود' : 'SKU / Barcode'}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                placeholder={isAr ? 'اسم الصنف بالعربية' : 'Arabic Item Name'}
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                placeholder={isAr ? 'الاسم بالإنجليزية (اختياري)' : 'English Item Name'}
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as 'product' | 'material' | 'service')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="product">{isAr ? 'منتج تام' : 'Finished Product'}</option>
                <option value="material">{isAr ? 'مادة خام' : 'Raw Material'}</option>
                <option value="service">{isAr ? 'خدمة' : 'Service'}</option>
              </select>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">{isAr ? 'سعر البيع' : 'Price'}</label>
                  <input
                    type="number"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Number(e.target.value))}
                    className="font-mono-tabular w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">{isAr ? 'التكلفة' : 'Cost'}</label>
                  <input
                    type="number"
                    value={costPrice}
                    onChange={(e) => setCostPrice(Number(e.target.value))}
                    className="font-mono-tabular w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">{isAr ? 'الرصيد' : 'Stock'}</label>
                  <input
                    type="number"
                    value={stockQty}
                    onChange={(e) => setStockQty(Number(e.target.value))}
                    className="font-mono-tabular w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: accentHex }}
              >
                {t.addInventoryItem}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 px-5 py-4 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
              {isAr ? `مستودع ${activeIndustry.nameAr}` : `${activeIndustry.nameEn} Inventory`} ({catalog.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3 text-start">SKU</th>
                    <th className="px-4 py-3 text-start">{isAr ? 'الصنف' : 'Item'}</th>
                    <th className="px-4 py-3 text-start">{isAr ? 'النوع' : 'Kind'}</th>
                    <th className="px-4 py-3 text-end">{isAr ? 'سعر البيع' : 'Price'}</th>
                    <th className="px-4 py-3 text-end">{isAr ? 'التكلفة' : 'Cost'}</th>
                    <th className="px-4 py-3 text-end">{isAr ? 'الكمية المتاحة' : 'On Hand'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {catalog.map((item) => (
                    <tr key={item.id}>
                      <td className="font-mono-tabular px-4 py-3 text-slate-500">{item.sku}</td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        {isAr ? item.nameAr : item.nameEn}
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-500">{item.kind}</td>
                      <td className="font-mono-tabular px-4 py-3 text-end">{item.unitPrice.toFixed(2)}</td>
                      <td className="font-mono-tabular px-4 py-3 text-end">{item.costPrice.toFixed(2)}</td>
                      <td className="font-mono-tabular px-4 py-3 text-end font-semibold">
                        {item.stockQty} {isAr ? item.unitAr : item.unitEn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === 'production' && (
        <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <Factory className="h-5 w-5" />
            <span>{t.produceBatch}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'استهلاك المواد الخام وإضافة المنتج التام مع رسملة التكلفة الصناعية مباشرة في الأستاذ العام.'
              : 'Consume raw material stock, increment finished goods, and capitalize direct overhead to GL.'}
          </p>
          <form onSubmit={handleBatchSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {isAr ? 'المنتج التام المستهدف' : 'Target Finished Item'}
              </label>
              <select
                value={finishedId}
                onChange={(e) => setFinishedId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {catalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {isAr ? 'الكمية المنتجة' : 'Finished Qty'}
              </label>
              <input
                type="number"
                min={1}
                value={finishedQty}
                onChange={(e) => setFinishedQty(Number(e.target.value))}
                className="font-mono-tabular w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {isAr ? 'المادة الخام المستهلكة' : 'Raw Material Consumed'}
              </label>
              <select
                value={rawId}
                onChange={(e) => setRawId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {catalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {isAr ? 'الكمية المستهلكة من الخام' : 'Raw Qty Used'}
              </label>
              <input
                type="number"
                min={1}
                value={rawQty}
                onChange={(e) => setRawQty(Number(e.target.value))}
                className="font-mono-tabular w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {isAr ? 'التكلفة الصناعية المباشرة (SAR)' : 'Direct Manufacturing Overhead (SAR)'}
              </label>
              <input
                type="number"
                min={1}
                value={overhead}
                onChange={(e) => setOverhead(Number(e.target.value))}
                className="font-mono-tabular w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rounded-lg px-5 py-2.5 text-xs font-semibold text-white"
                style={{ backgroundColor: accentHex }}
              >
                {t.produceBatch}
              </button>
            </div>
          </form>
        </section>
      )}

      {tab === 'hr' && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-slate-600 dark:text-slate-300" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {isAr ? 'الموارد البشرية ومسير الرواتب الآلي' : 'Human Resources & Payroll'}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="month"
                value={payrollPeriod}
                onChange={(e) => setPayrollPeriod(e.target.value)}
                className="font-mono-tabular rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => {
                  onRunPayroll(payrollPeriod);
                  setNotice(
                    isAr
                      ? `تم اعتماد مسير رواتب (${payrollPeriod}) وترحيل القيد المالي للرواتب.`
                      : `Payroll (${payrollPeriod}) approved and posted to Salaries GL.`,
                  );
                }}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: accentHex }}
              >
                {t.runPayroll}
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? 'الموظف' : 'Employee'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'المسمى الوظيفي' : 'Role'}</th>
                  <th className="px-4 py-3 text-end">{isAr ? 'الأساسي' : 'Base'}</th>
                  <th className="px-4 py-3 text-end">{isAr ? 'البدلات' : 'Allowances'}</th>
                  <th className="px-4 py-3 text-end">{isAr ? 'الإجمالي' : 'Gross'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {isAr ? emp.nameAr : emp.nameEn}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{isAr ? emp.roleAr : emp.roleEn}</td>
                    <td className="font-mono-tabular px-4 py-3 text-end">{emp.baseSalary.toFixed(2)}</td>
                    <td className="font-mono-tabular px-4 py-3 text-end">{emp.allowances.toFixed(2)}</td>
                    <td className="font-mono-tabular px-4 py-3 text-end font-semibold">
                      {(emp.baseSalary + emp.allowances).toFixed(2)} SAR
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'branches' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
              <Building2 className="h-4 w-4" />
              <span>{isAr ? 'الفروع المعتمدة' : 'Registered Branches'}</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {branches.map((br) => (
                <div key={br.id} className="flex items-center justify-between py-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {isAr ? br.nameAr : br.nameEn}
                    </div>
                    <div className="text-slate-500">{isAr ? br.cityAr : br.cityEn}</div>
                  </div>
                  <span className="font-mono-tabular text-slate-500">{br.code}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 pb-3 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
              {isAr ? 'مراكز التكلفة' : 'Cost Centers'}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {costCenters.map((cc) => (
                <div key={cc.id} className="flex items-center justify-between py-3 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {isAr ? cc.nameAr : cc.nameEn}
                  </span>
                  <span className="font-mono-tabular text-slate-500">{cc.code}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
