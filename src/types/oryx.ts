export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type CurrencyCode = 'SAR' | 'USD' | 'AED' | 'EUR';
export type RoleId = 'owner' | 'accountant' | 'operations' | 'cashier';

export type NavSection =
  | 'dashboard'
  | 'operations'
  | 'accounting'
  | 'modules'
  | 'industries'
  | 'marketplace';

export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface Account {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  type: AccountType;
  isSystem?: boolean;
}

export interface JournalLine {
  accountId: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  number: string;
  date: string;
  descriptionAr: string;
  descriptionEn: string;
  sourceModule: 'manual' | 'sales' | 'purchase' | 'expense' | 'payroll' | 'opening' | 'production';
  sourceRef?: string;
  branchId: string;
  costCenterId: string;
  currency: CurrencyCode;
  exchangeRate: number;
  lines: JournalLine[];
  createdBy: string;
  synced: boolean;
}

export interface CustomFieldDef {
  id: string;
  key: string;
  labelAr: string;
  labelEn: string;
  type: 'text' | 'number' | 'select';
  options?: string[];
  required?: boolean;
  appliesTo: 'order' | 'item';
}

export interface CatalogItem {
  id: string;
  sku: string;
  nameAr: string;
  nameEn: string;
  kind: 'product' | 'service' | 'material';
  unitPrice: number;
  costPrice: number;
  stockQty: number;
  reorderLevel: number;
  unitAr: string;
  unitEn: string;
  attributes: Record<string, string | number>;
}

export interface OperationalOrder {
  id: string;
  number: string;
  type: 'sale' | 'purchase' | 'expense' | 'work_order';
  date: string;
  partyName: string;
  branchId: string;
  costCenterId: string;
  currency: CurrencyCode;
  paymentMethod: 'cash' | 'bank' | 'credit';
  items: Array<{
    itemId: string;
    nameAr: string;
    nameEn: string;
    qty: number;
    unitPrice: number;
    unitCost: number;
  }>;
  subtotal: number;
  taxAmount: number;
  total: number;
  customValues: Record<string, string | number>;
  journalEntryId?: string;
  status: 'completed' | 'in_progress' | 'draft';
}

export interface Branch {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
}

export interface CostCenter {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
}

export interface Employee {
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  branchId: string;
  baseSalary: number;
  allowances: number;
}

export interface IndustryProfile {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  categoryAr: string;
  categoryEn: string;
  orderNounAr: string;
  orderNounEn: string;
  itemNounAr: string;
  itemNounEn: string;
  recommendedModules: string[];
  customFields: CustomFieldDef[];
  defaultCatalog: CatalogItem[];
  sampleOrders: OperationalOrder[];
}

export interface AddonItem {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: 'operations' | 'finance' | 'hr' | 'compliance';
  priceTier: 'free' | 'pro';
  priceLabelAr: string;
  priceLabelEn: string;
  targetTab?: 'inventory' | 'hr' | 'production' | 'branches';
}

export interface ThemePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  accentHex: string;
  accentHoverHex: string;
  mode: ThemeMode;
  descriptionAr: string;
  descriptionEn: string;
}

export interface BrandConfig {
  organizationNameAr: string;
  organizationNameEn: string;
  accentHex: string;
  themePresetId: string;
  logoText: string;
  taxRate: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: RoleId;
  actorName: string;
  actionAr: string;
  actionEn: string;
  module: string;
  refId?: string;
}
