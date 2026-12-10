import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_BRANCHES,
  DEFAULT_COST_CENTERS,
  DEFAULT_EMPLOYEES,
  INDUSTRY_PROFILES,
} from '../data/industries';
import { THEME_PRESETS } from '../data/addons';
import {
  buildPayrollAccountingPost,
  buildPurchaseOrExpensePost,
  buildSaleAccountingPost,
  computeFinancialStatements,
  computeTrialBalance,
  createBalancedJournalEntry,
  roundMoney,
} from '../engine/accounting';
import type {
  Account,
  AuditLogEntry,
  Branch,
  BrandConfig,
  CatalogItem,
  CostCenter,
  CurrencyCode,
  CustomFieldDef,
  Employee,
  IndustryProfile,
  JournalEntry,
  JournalLine,
  Language,
  OperationalOrder,
  RoleId,
  ThemeMode,
} from '../types/oryx';

const STORAGE_KEY = 'oryx_os_state_v1';

export interface OryxState {
  language: Language;
  themeMode: ThemeMode;
  activeRole: RoleId;
  activeIndustryId: string;
  activeBranchId: string;
  displayCurrency: CurrencyCode;
  industries: IndustryProfile[];
  catalogsByIndustry: Record<string, CatalogItem[]>;
  ordersByIndustry: Record<string, OperationalOrder[]>;
  accounts: Account[];
  journalEntries: JournalEntry[];
  branches: Branch[];
  costCenters: CostCenter[];
  employees: Employee[];
  installedAddons: string[];
  brand: BrandConfig;
  auditLogs: AuditLogEntry[];
}

function buildInitialState(): OryxState {
  const defaultIndustry = INDUSTRY_PROFILES[0]; // Print Shop showcases custom fields richly right away
  const catalogsByIndustry: Record<string, CatalogItem[]> = {};
  const ordersByIndustry: Record<string, OperationalOrder[]> = {};

  for (const ind of INDUSTRY_PROFILES) {
    catalogsByIndustry[ind.id] = ind.defaultCatalog.map((item) => ({ ...item }));
    ordersByIndustry[ind.id] = ind.sampleOrders.map((ord) => ({ ...ord }));
  }

  const openingEntry = createBalancedJournalEntry({
    id: 'je-opening-1',
    number: 'JE-2026-0001',
    date: '2026-12-01',
    descriptionAr: 'قيد افتتاحي موحد — رأس المال والأصول والسيولة',
    descriptionEn: 'Unified Opening Entry — Capital, Assets & Cash',
    sourceModule: 'opening',
    branchId: 'br-hq',
    costCenterId: 'cc-admin',
    currency: 'SAR',
    lines: [
      { accountId: 'acc-1010', debit: 18500, credit: 0, memo: 'Opening Cash' },
      { accountId: 'acc-1020', debit: 145000, credit: 0, memo: 'Opening Bank' },
      { accountId: 'acc-1200', debit: 64000, credit: 0, memo: 'Opening Inventory' },
      { accountId: 'acc-1500', debit: 120000, credit: 0, memo: 'Fixed Equipment' },
      { accountId: 'acc-3000', debit: 0, credit: 347500, memo: 'Capital Equity' },
    ],
    createdBy: 'FLOW LINES System',
    synced: true,
  });

  const sampleSale = defaultIndustry.sampleOrders[0];
  const sampleSaleEntry = buildSaleAccountingPost({
    entryNumber: 'JE-2026-0002',
    date: sampleSale.date,
    partyName: sampleSale.partyName,
    paymentMethod: sampleSale.paymentMethod,
    subtotal: sampleSale.subtotal,
    taxAmount: sampleSale.taxAmount,
    cogsAmount: sampleSale.items.reduce((s, it) => s + it.unitCost * it.qty, 0),
    branchId: sampleSale.branchId,
    costCenterId: sampleSale.costCenterId,
    currency: sampleSale.currency,
    sourceRef: sampleSale.number,
    createdBy: 'خالد المنصور',
  });
  sampleSaleEntry.synced = true;
  ordersByIndustry[defaultIndustry.id][0].journalEntryId = sampleSaleEntry.id;

  const sampleExpenseEntry = buildPurchaseOrExpensePost({
    entryNumber: 'JE-2026-0003',
    date: '2026-12-09',
    partyName: 'شركة الطاقة والمرافق',
    kind: 'expense',
    paymentMethod: 'bank',
    subtotal: 1200,
    taxAmount: 180,
    branchId: 'br-hq',
    costCenterId: 'cc-admin',
    currency: 'SAR',
    sourceRef: 'EXP-2026-004',
    createdBy: 'سارة العتيبي',
  });
  sampleExpenseEntry.synced = true;

  return {
    language: 'ar',
    themeMode: 'light',
    activeRole: 'owner',
    activeIndustryId: defaultIndustry.id,
    activeBranchId: 'br-hq',
    displayCurrency: 'SAR',
    industries: INDUSTRY_PROFILES,
    catalogsByIndustry,
    ordersByIndustry,
    accounts: DEFAULT_ACCOUNTS,
    journalEntries: [sampleExpenseEntry, sampleSaleEntry, openingEntry],
    branches: DEFAULT_BRANCHES,
    costCenters: DEFAULT_COST_CENTERS,
    employees: DEFAULT_EMPLOYEES,
    installedAddons: ['pos', 'inventory', 'production', 'hr', 'branches', 'vat'],
    brand: {
      organizationNameAr: 'مجموعة فلو لاينز التشغيلية',
      organizationNameEn: 'FLOW LINES Enterprise Group',
      accentHex: '#0f766e',
      themePresetId: 'emerald-ledger',
      logoText: 'ORYX',
      taxRate: 0.15,
    },
    auditLogs: [
      {
        id: 'aud-1',
        timestamp: '2026-12-09 14:22',
        actorRole: 'owner',
        actorName: 'FLOW LINES Admin',
        actionAr: 'تهيئة النظام المالي الموحد واعتماد القيد الافتتاحي المتوازن',
        actionEn: 'Initialized unified ledger and posted balanced opening entry',
        module: 'accounting',
        refId: 'JE-2026-0001',
      },
      {
        id: 'aud-2',
        timestamp: '2026-12-09 16:05',
        actorRole: 'operations',
        actorName: 'خالد المنصور',
        actionAr: 'اعتماد أمر الطباعة PRT-2026-014 وترحيل القيد المحاسبي آلياً',
        actionEn: 'Approved order PRT-2026-014 and auto-posted journal entry',
        module: 'operations',
        refId: 'PRT-2026-014',
      },
    ],
  };
}

function loadState(): OryxState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as OryxState;
    if (!parsed || !parsed.industries || !parsed.accounts) {
      return buildInitialState();
    }
    return parsed;
  } catch {
    return buildInitialState();
  }
}

export function useOryxStore() {
  const [state, setState] = useState<OryxState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = state.language;
    html.dir = state.language === 'ar' ? 'rtl' : 'ltr';
    if (state.themeMode === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    html.style.setProperty('--oryx-accent', state.brand.accentHex);
  }, [state.language, state.themeMode, state.brand.accentHex]);

  const activeIndustry = useMemo(
    () => state.industries.find((i) => i.id === state.activeIndustryId) ?? state.industries[0],
    [state.industries, state.activeIndustryId],
  );

  const activeCatalog = useMemo(
    () => state.catalogsByIndustry[activeIndustry.id] ?? [],
    [state.catalogsByIndustry, activeIndustry.id],
  );

  const activeOrders = useMemo(
    () => state.ordersByIndustry[activeIndustry.id] ?? [],
    [state.ordersByIndustry, activeIndustry.id],
  );

  const trialBalance = useMemo(
    () => computeTrialBalance(state.accounts, state.journalEntries),
    [state.accounts, state.journalEntries],
  );

  const financialStatements = useMemo(
    () => computeFinancialStatements(state.accounts, state.journalEntries),
    [state.accounts, state.journalEntries],
  );

  const unsyncedCount = useMemo(
    () => state.journalEntries.filter((e) => !e.synced).length,
    [state.journalEntries],
  );

  const nowStamp = () => {
    const d = new Date();
    return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
  };

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setState((prev) => ({ ...prev, themeMode }));
  }, []);

  const setActiveBranch = useCallback((activeBranchId: string) => {
    setState((prev) => ({ ...prev, activeBranchId }));
  }, []);

  const setDisplayCurrency = useCallback((displayCurrency: CurrencyCode) => {
    setState((prev) => ({ ...prev, displayCurrency }));
  }, []);

  const setActiveRole = useCallback((activeRole: RoleId) => {
    setState((prev) => ({
      ...prev,
      activeRole,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: nowStamp(),
          actorRole: activeRole,
          actorName: activeRole.toUpperCase(),
          actionAr: `تبديل جلسة الصلاحية النشطة إلى (${activeRole})`,
          actionEn: `Switched active RBAC role to (${activeRole})`,
          module: 'security',
        },
        ...prev.auditLogs,
      ],
    }));
  }, []);

  const switchIndustry = useCallback((industryId: string) => {
    setState((prev) => {
      const target = prev.industries.find((i) => i.id === industryId);
      if (!target) return prev;
      return {
        ...prev,
        activeIndustryId: industryId,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            timestamp: nowStamp(),
            actorRole: prev.activeRole,
            actorName: prev.activeRole,
            actionAr: `تفعيل بيئة النشاط المتخصصة: ${target.nameAr}`,
            actionEn: `Activated specialized industry profile: ${target.nameEn}`,
            module: 'industries',
            refId: target.code,
          },
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const submitOperationalOrder = useCallback(
    (payload: {
      type: 'sale' | 'purchase' | 'expense';
      partyName: string;
      paymentMethod: 'cash' | 'bank' | 'credit';
      currency: CurrencyCode;
      costCenterId: string;
      lines: Array<{ itemId: string; qty: number; customUnitPrice?: number }>;
      customValues: Record<string, string | number>;
    }) => {
      setState((prev) => {
        const indId = prev.activeIndustryId;
        const catalog = [...(prev.catalogsByIndustry[indId] ?? [])];
        const existingOrders = prev.ordersByIndustry[indId] ?? [];
        const orderNumber = `${payload.type === 'sale' ? 'ORD' : payload.type === 'purchase' ? 'PUR' : 'EXP'}-${String(existingOrders.length + 101).padStart(3, '0')}`;
        const entryNumber = `JE-2026-${String(prev.journalEntries.length + 1).padStart(4, '0')}`;
        const date = new Date().toISOString().slice(0, 10);

        const resolvedItems = payload.lines.map((line) => {
          const catIndex = catalog.findIndex((c) => c.id === line.itemId);
          const item = catalog[catIndex];
          const unitPrice = line.customUnitPrice ?? item?.unitPrice ?? 0;
          const unitCost = item?.costPrice ?? 0;

          if (item && item.kind !== 'service') {
            const delta = payload.type === 'sale' ? -line.qty : payload.type === 'purchase' ? line.qty : 0;
            catalog[catIndex] = {
              ...item,
              stockQty: Math.max(0, item.stockQty + delta),
            };
          }

          return {
            itemId: line.itemId,
            nameAr: item?.nameAr ?? line.itemId,
            nameEn: item?.nameEn ?? line.itemId,
            qty: line.qty,
            unitPrice,
            unitCost,
          };
        });

        const subtotal = roundMoney(
          resolvedItems.reduce((sum, it) => sum + it.unitPrice * it.qty, 0),
        );
        const taxRate = prev.installedAddons.includes('vat') ? prev.brand.taxRate : 0;
        const taxAmount = roundMoney(subtotal * taxRate);
        const total = roundMoney(subtotal + taxAmount);
        const cogsAmount = roundMoney(
          resolvedItems.reduce((sum, it) => sum + it.unitCost * it.qty, 0),
        );

        const journalEntry =
          payload.type === 'sale'
            ? buildSaleAccountingPost({
                entryNumber,
                date,
                partyName: payload.partyName,
                paymentMethod: payload.paymentMethod,
                subtotal,
                taxAmount,
                cogsAmount,
                branchId: prev.activeBranchId,
                costCenterId: payload.costCenterId,
                currency: payload.currency,
                sourceRef: orderNumber,
                createdBy: prev.activeRole,
              })
            : buildPurchaseOrExpensePost({
                entryNumber,
                date,
                partyName: payload.partyName,
                kind: payload.type,
                paymentMethod: payload.paymentMethod,
                subtotal,
                taxAmount,
                branchId: prev.activeBranchId,
                costCenterId: payload.costCenterId,
                currency: payload.currency,
                sourceRef: orderNumber,
                createdBy: prev.activeRole,
              });

        const newOrder: OperationalOrder = {
          id: `ord-${Date.now()}`,
          number: orderNumber,
          type: payload.type,
          date,
          partyName: payload.partyName,
          branchId: prev.activeBranchId,
          costCenterId: payload.costCenterId,
          currency: payload.currency,
          paymentMethod: payload.paymentMethod,
          items: resolvedItems,
          subtotal,
          taxAmount,
          total,
          customValues: payload.customValues,
          journalEntryId: journalEntry.id,
          status: 'completed',
        };

        return {
          ...prev,
          catalogsByIndustry: {
            ...prev.catalogsByIndustry,
            [indId]: catalog,
          },
          ordersByIndustry: {
            ...prev.ordersByIndustry,
            [indId]: [newOrder, ...existingOrders],
          },
          journalEntries: [journalEntry, ...prev.journalEntries],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              timestamp: nowStamp(),
              actorRole: prev.activeRole,
              actorName: prev.activeRole,
              actionAr: `ترحيل عملية (${orderNumber}) تلقائياً إلى القيد (${entryNumber})`,
              actionEn: `Posted operation (${orderNumber}) automatically to journal (${entryNumber})`,
              module: 'operations',
              refId: orderNumber,
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [],
  );

  const postManualJournalEntry = useCallback(
    (payload: {
      descriptionAr: string;
      descriptionEn: string;
      currency: CurrencyCode;
      costCenterId: string;
      lines: JournalLine[];
    }) => {
      setState((prev) => {
        const entryNumber = `JE-2026-${String(prev.journalEntries.length + 1).padStart(4, '0')}`;
        const entry = createBalancedJournalEntry({
          number: entryNumber,
          date: new Date().toISOString().slice(0, 10),
          descriptionAr: payload.descriptionAr,
          descriptionEn: payload.descriptionEn,
          sourceModule: 'manual',
          branchId: prev.activeBranchId,
          costCenterId: payload.costCenterId,
          currency: payload.currency,
          lines: payload.lines,
          createdBy: prev.activeRole,
          synced: false,
        });

        return {
          ...prev,
          journalEntries: [entry, ...prev.journalEntries],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              timestamp: nowStamp(),
              actorRole: prev.activeRole,
              actorName: prev.activeRole,
              actionAr: `إضافة قيد يومي يدوي متوازن (${entryNumber})`,
              actionEn: `Posted balanced manual journal entry (${entryNumber})`,
              module: 'accounting',
              refId: entryNumber,
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [],
  );

  const addCatalogItem = useCallback(
    (item: Omit<CatalogItem, 'id'>) => {
      setState((prev) => {
        const indId = prev.activeIndustryId;
        const current = prev.catalogsByIndustry[indId] ?? [];
        const newItem: CatalogItem = { ...item, id: `item-${Date.now()}` };
        return {
          ...prev,
          catalogsByIndustry: {
            ...prev.catalogsByIndustry,
            [indId]: [newItem, ...current],
          },
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              timestamp: nowStamp(),
              actorRole: prev.activeRole,
              actorName: prev.activeRole,
              actionAr: `إضافة صنف للمستودع: ${item.nameAr}`,
              actionEn: `Added inventory SKU: ${item.nameEn}`,
              module: 'inventory',
              refId: item.sku,
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [],
  );

  const runPayrollCycle = useCallback((periodLabel: string) => {
    setState((prev) => {
      const totalGross = roundMoney(
        prev.employees.reduce((s, e) => s + e.baseSalary + e.allowances, 0),
      );
      const entryNumber = `JE-2026-${String(prev.journalEntries.length + 1).padStart(4, '0')}`;
      const entry = buildPayrollAccountingPost({
        entryNumber,
        date: new Date().toISOString().slice(0, 10),
        periodLabel,
        totalGross,
        branchId: prev.activeBranchId,
        costCenterId: 'cc-admin',
        createdBy: prev.activeRole,
      });

      return {
        ...prev,
        journalEntries: [entry, ...prev.journalEntries],
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            timestamp: nowStamp(),
            actorRole: prev.activeRole,
            actorName: prev.activeRole,
            actionAr: `اعتماد مسير رواتب (${periodLabel}) بمبلغ ${totalGross} ر.س`,
            actionEn: `Approved payroll (${periodLabel}) totaling ${totalGross} SAR`,
            module: 'hr',
            refId: entryNumber,
          },
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const executeProductionBatch = useCallback(
    (payload: { finishedItemId: string; rawMaterialId: string; finishedQty: number; rawQty: number; laborOverhead: number }) => {
      setState((prev) => {
        const indId = prev.activeIndustryId;
        const catalog = [...(prev.catalogsByIndustry[indId] ?? [])];
        const finIdx = catalog.findIndex((i) => i.id === payload.finishedItemId);
        const rawIdx = catalog.findIndex((i) => i.id === payload.rawMaterialId);
        if (finIdx === -1 || rawIdx === -1) return prev;

        catalog[finIdx] = { ...catalog[finIdx], stockQty: catalog[finIdx].stockQty + payload.finishedQty };
        catalog[rawIdx] = { ...catalog[rawIdx], stockQty: Math.max(0, catalog[rawIdx].stockQty - payload.rawQty) };

        const entryNumber = `JE-2026-${String(prev.journalEntries.length + 1).padStart(4, '0')}`;
        const entry = createBalancedJournalEntry({
          number: entryNumber,
          date: new Date().toISOString().slice(0, 10),
          descriptionAr: `أمر تصنيع وتحويل خامات إلى ${catalog[finIdx].nameAr}`,
          descriptionEn: `Production batch conversion to ${catalog[finIdx].nameEn}`,
          sourceModule: 'production',
          branchId: prev.activeBranchId,
          costCenterId: 'cc-ops',
          currency: 'SAR',
          lines: [
            { accountId: 'acc-1200', debit: roundMoney(payload.laborOverhead), credit: 0, memo: 'Finished Goods Overhead Capitalized' },
            { accountId: 'acc-1010', debit: 0, credit: roundMoney(payload.laborOverhead), memo: 'Direct Production Cash Overhead' },
          ],
          createdBy: prev.activeRole,
          synced: false,
        });

        return {
          ...prev,
          catalogsByIndustry: {
            ...prev.catalogsByIndustry,
            [indId]: catalog,
          },
          journalEntries: [entry, ...prev.journalEntries],
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              timestamp: nowStamp(),
              actorRole: prev.activeRole,
              actorName: prev.activeRole,
              actionAr: `تنفيذ أمر إنتاج (+${payload.finishedQty} ${catalog[finIdx].nameAr})`,
              actionEn: `Executed production batch (+${payload.finishedQty} ${catalog[finIdx].nameEn})`,
              module: 'production',
              refId: entryNumber,
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [],
  );

  const addCustomFieldToActiveIndustry = useCallback(
    (field: Omit<CustomFieldDef, 'id'>) => {
      setState((prev) => {
        const industries = prev.industries.map((ind) => {
          if (ind.id !== prev.activeIndustryId) return ind;
          return {
            ...ind,
            customFields: [
              ...ind.customFields,
              { ...field, id: `cf-${Date.now()}` },
            ],
          };
        });
        return {
          ...prev,
          industries,
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              timestamp: nowStamp(),
              actorRole: prev.activeRole,
              actorName: prev.activeRole,
              actionAr: `إضافة حقل مخصص (${field.labelAr}) للنشاط النشط`,
              actionEn: `Added custom schema field (${field.labelEn}) to active industry`,
              module: 'industries',
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [],
  );

  const removeCustomFieldFromActiveIndustry = useCallback((fieldId: string) => {
    setState((prev) => ({
      ...prev,
      industries: prev.industries.map((ind) =>
        ind.id === prev.activeIndustryId
          ? { ...ind, customFields: ind.customFields.filter((f) => f.id !== fieldId) }
          : ind,
      ),
    }));
  }, []);

  const createCustomIndustry = useCallback(
    (payload: { nameAr: string; nameEn: string; taglineAr: string; taglineEn: string; orderNounAr: string; orderNounEn: string }) => {
      const id = `custom_ind_${Date.now()}`;
      const newIndustry: IndustryProfile = {
        id,
        code: `IND-${String(Math.floor(100 + Math.random() * 899))}`,
        nameAr: payload.nameAr,
        nameEn: payload.nameEn,
        taglineAr: payload.taglineAr,
        taglineEn: payload.taglineEn,
        categoryAr: 'نشاط مخصص',
        categoryEn: 'Custom',
        orderNounAr: payload.orderNounAr,
        orderNounEn: payload.orderNounEn,
        itemNounAr: 'بند / خدمة',
        itemNounEn: 'Item / Service',
        recommendedModules: ['pos', 'inventory', 'branches'],
        customFields: [
          { id: `cf-${Date.now()}`, key: 'specNotes', labelAr: 'مواصفات التنفيذ الخاصة', labelEn: 'Custom Specification', type: 'text', appliesTo: 'order' },
        ],
        defaultCatalog: [
          {
            id: `itm-${Date.now()}`,
            sku: 'CUS-001',
            nameAr: 'خدمة / منتج أساسي',
            nameEn: 'Primary Item / Service',
            kind: 'service',
            unitPrice: 500,
            costPrice: 180,
            stockQty: 100,
            reorderLevel: 10,
            unitAr: 'وحدة',
            unitEn: 'Unit',
            attributes: {},
          },
        ],
        sampleOrders: [],
      };

      setState((prev) => ({
        ...prev,
        industries: [...prev.industries, newIndustry],
        catalogsByIndustry: {
          ...prev.catalogsByIndustry,
          [id]: newIndustry.defaultCatalog,
        },
        ordersByIndustry: {
          ...prev.ordersByIndustry,
          [id]: [],
        },
        activeIndustryId: id,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            timestamp: nowStamp(),
            actorRole: prev.activeRole,
            actorName: prev.activeRole,
            actionAr: `إنشاء وتفعيل نشاط جديد في المكتبة: ${payload.nameAr}`,
            actionEn: `Created and activated new industry profile: ${payload.nameEn}`,
            module: 'industries',
            refId: newIndustry.code,
          },
          ...prev.auditLogs,
        ],
      }));
    },
    [],
  );

  const toggleAddon = useCallback((addonId: string) => {
    setState((prev) => {
      const exists = prev.installedAddons.includes(addonId);
      const installedAddons = exists
        ? prev.installedAddons.filter((id) => id !== addonId)
        : [...prev.installedAddons, addonId];
      return {
        ...prev,
        installedAddons,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            timestamp: nowStamp(),
            actorRole: prev.activeRole,
            actorName: prev.activeRole,
            actionAr: `${exists ? 'إلغاء تفعيل' : 'تفعيل'} الإضافة (${addonId}) من المتجر الداخلي`,
            actionEn: `${exists ? 'Deactivated' : 'Activated'} store module (${addonId})`,
            module: 'marketplace',
            refId: addonId,
          },
          ...prev.auditLogs,
        ],
      };
    });
  }, []);

  const applyThemePreset = useCallback((presetId: string) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setState((prev) => ({
      ...prev,
      themeMode: preset.mode,
      brand: {
        ...prev.brand,
        accentHex: preset.accentHex,
        themePresetId: preset.id,
      },
    }));
  }, []);

  const updateBrand = useCallback((patch: Partial<BrandConfig>) => {
    setState((prev) => ({
      ...prev,
      brand: { ...prev.brand, ...patch },
    }));
  }, []);

  const syncOfflineQueue = useCallback(() => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.map((e) => ({ ...e, synced: true })),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: nowStamp(),
          actorRole: prev.activeRole,
          actorName: prev.activeRole,
          actionAr: 'مزامنة جميع العمليات المحلية المعلقة بنجاح',
          actionEn: 'Synchronized all pending offline ledger operations',
          module: 'sync',
        },
        ...prev.auditLogs,
      ],
    }));
  }, []);

  const importStateJson = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as OryxState;
      if (!parsed.accounts || !parsed.industries) return false;
      setState(parsed);
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildInitialState();
    setState(fresh);
  }, []);

  return {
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
  };
}
