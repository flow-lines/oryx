import { useState, type FormEvent } from 'react';
import { Check, Lock, Plus, Trash2 } from 'lucide-react';
import type { CustomFieldDef, IndustryProfile, Language, RoleId } from '../types/oryx';

interface IndustryStudioViewProps {
  language: Language;
  t: Record<string, string>;
  industries: IndustryProfile[];
  activeIndustry: IndustryProfile;
  activeRole: RoleId;
  accentHex: string;
  onSwitchIndustry: (id: string) => void;
  onAddCustomField: (field: Omit<CustomFieldDef, 'id'>) => void;
  onRemoveCustomField: (fieldId: string) => void;
  onCreateIndustry: (payload: {
    nameAr: string;
    nameEn: string;
    taglineAr: string;
    taglineEn: string;
    orderNounAr: string;
    orderNounEn: string;
  }) => void;
}

export function IndustryStudioView({
  language,
  t,
  industries,
  activeIndustry,
  activeRole,
  accentHex,
  onSwitchIndustry,
  onAddCustomField,
  onRemoveCustomField,
  onCreateIndustry,
}: IndustryStudioViewProps) {
  const isAr = language === 'ar';

  const [labelAr, setLabelAr] = useState('');
  const [labelEn, setLabelEn] = useState('');
  const [fieldType, setFieldType] = useState<'text' | 'number' | 'select'>('text');
  const [optionsCsv, setOptionsCsv] = useState('');

  const [newIndAr, setNewIndAr] = useState('');
  const [newIndEn, setNewIndEn] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [notice, setNotice] = useState('');

  if (activeRole === 'cashier') {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
        <Lock className="h-8 w-8 text-slate-400" />
        <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
          {isAr ? 'تخصيص الأنشطة مقيد للمدراء' : 'Schema Studio Restricted'}
        </h2>
      </div>
    );
  }

  const handleAddField = (e: FormEvent) => {
    e.preventDefault();
    if (!labelAr.trim()) return;
    const en = labelEn.trim() || labelAr.trim();
    const key = `cf_${en.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString().slice(-4)}`;
    onAddCustomField({
      key,
      labelAr: labelAr.trim(),
      labelEn: en,
      type: fieldType,
      options:
        fieldType === 'select'
          ? optionsCsv
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
      appliesTo: 'order',
    });
    setLabelAr('');
    setLabelEn('');
    setOptionsCsv('');
    setNotice(
      isAr
        ? 'تمت إضافة الحقل المخصص وسيظهر مباشرة في شاشة العمليات ونقطة البيع.'
        : 'Custom field added and immediately active in Operations & POS.',
    );
  };

  const handleCreateIndustry = (e: FormEvent) => {
    e.preventDefault();
    if (!newIndAr.trim()) return;
    onCreateIndustry({
      nameAr: newIndAr.trim(),
      nameEn: newIndEn.trim() || newIndAr.trim(),
      taglineAr: newTagline.trim() || 'بيئة عمل مخصصة قابلة للتوسع والربط المحاسبي',
      taglineEn: newTagline.trim() || 'Custom extensible workspace connected to unified ledger',
      orderNounAr: 'أمر تشغيل',
      orderNounEn: 'Operation Order',
    });
    setNewIndAr('');
    setNewIndEn('');
    setNewTagline('');
    setNotice(isAr ? 'تم إنشاء النشاط الجديد وتفعيله.' : 'New industry profile created and activated.');
  };

  return (
    <div className="space-y-8">
      {notice && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Industry Profiles Library */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? 'مكتبة الأنشطة المتخصصة' : 'Specialized Industry Library'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'اختر نشاط منشأتك لتتكيف الحقول والكتالوج والعمليات تلقائياً مع الحفاظ على النظام المالي الموحد.'
              : 'Select any industry profile to adapt schemas, catalogs, and workflows while keeping the unified ledger intact.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {industries.map((ind) => {
            const isActive = ind.id === activeIndustry.id;
            return (
              <div
                key={ind.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors dark:bg-slate-900 ${
                  isActive
                    ? 'border-slate-900 dark:border-white'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-tabular">{ind.code}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{isAr ? ind.categoryAr : ind.categoryEn}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{ind.customFields.length} {isAr ? 'حقول' : 'fields'}</span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {isAr ? ind.nameAr : ind.nameEn}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {isAr ? ind.taglineAr : ind.taglineEn}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSwitchIndustry(ind.id)}
                    disabled={isActive}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-opacity whitespace-nowrap ${
                      isActive
                        ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        : 'text-white hover:opacity-90'
                    }`}
                    style={!isActive ? { backgroundColor: accentHex } : undefined}
                  >
                    {isActive && <Check className="h-3.5 w-3.5" />}
                    <span>{isActive ? t.activeBadge : t.switchIndustryAction}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dynamic Custom Fields Studio + New Industry Builder */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {isAr
              ? `تخصيص حقول النشاط الحالي (${activeIndustry.nameAr})`
              : `Dynamic Schema Fields (${activeIndustry.nameEn})`}
          </h3>

          <div className="mt-4 divide-y divide-slate-100 border-y border-slate-100 dark:divide-slate-800 dark:border-slate-800">
            {activeIndustry.customFields.map((field) => (
              <div key={field.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {isAr ? field.labelAr : field.labelEn}
                  </span>
                  <span className="mx-2 text-slate-400">·</span>
                  <span className="font-mono-tabular text-slate-500">{field.type}</span>
                </div>
                <button
                  type="button"
                  aria-label={`Delete field ${field.labelEn}`}
                  onClick={() => onRemoveCustomField(field.id)}
                  className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddField} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cf-new-ar" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.fieldLabelAr}
              </label>
              <input
                id="cf-new-ar"
                type="text"
                value={labelAr}
                onChange={(e) => setLabelAr(e.target.value)}
                placeholder={isAr ? 'مثال: رقم اللوحة / الضمان' : 'e.g. Warranty Period'}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="cf-new-en" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.fieldLabelEn}
              </label>
              <input
                id="cf-new-en"
                type="text"
                value={labelEn}
                onChange={(e) => setLabelEn(e.target.value)}
                placeholder="e.g. Warranty Period"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="cf-new-type" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.fieldType}
              </label>
              <select
                id="cf-new-type"
                value={fieldType}
                onChange={(e) => setFieldType(e.target.value as 'text' | 'number' | 'select')}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="text">{isAr ? 'نص' : 'Text'}</option>
                <option value="number">{isAr ? 'رقم' : 'Number'}</option>
                <option value="select">{isAr ? 'قائمة اختيارات' : 'Select Options'}</option>
              </select>
            </div>
            {fieldType === 'select' && (
              <div>
                <label htmlFor="cf-new-opts" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {isAr ? 'الخيارات (مفصولة بفاصلة ,)' : 'Options (comma separated)'}
                </label>
                <input
                  id="cf-new-opts"
                  type="text"
                  value={optionsCsv}
                  onChange={(e) => setOptionsCsv(e.target.value)}
                  placeholder="A, B, C"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: accentHex }}
              >
                <Plus className="h-4 w-4" />
                <span>{t.addCustomField}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.createNewIndustry}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isAr
              ? 'أضف أي نشاط جديد (مبادرة مجتمعية، مقاولات، لوجستيات) دون كتابة سطر كود.'
              : 'Launch any new vertical (Logistics, Contracting, Community NGO) without custom code.'}
          </p>
          <form onSubmit={handleCreateIndustry} className="mt-4 space-y-3">
            <input
              type="text"
              placeholder={isAr ? 'اسم النشاط بالعربية (مثال: شركة مقاولات)' : 'Industry Name (Arabic)'}
              value={newIndAr}
              onChange={(e) => setNewIndAr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="text"
              placeholder={isAr ? 'الاسم بالإنجليزية (مثال: Construction & Contracting)' : 'Industry Name (English)'}
              value={newIndEn}
              onChange={(e) => setNewIndEn(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              type="text"
              placeholder={isAr ? 'وصف موجز لطبيعة العمليات' : 'Short workflow description'}
              value={newTagline}
              onChange={(e) => setNewTagline(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full rounded-lg px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: accentHex }}
            >
              {t.createNewIndustry}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
