/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppState, Product, ProductUnit } from '../types';
import { formatNumberPersian } from './jalali';

export const DEFAULT_STATE: AppState = {
  personGroups: [
    { id: 'pg-1', name: 'تامین کنندگان' },
    { id: 'pg-2', name: 'مشتریان و خریداران' },
    { id: 'pg-3', name: 'پرسنل داخلی و انبارداران' }
  ],
  persons: [
    { id: 'p-1', name: 'حسن حسینی (انباردار)', personGroupId: 'pg-3', phone: '09121111111', isActive: true },
    { id: 'p-2', name: 'شرکت بازرگانی آرد البرز', personGroupId: 'pg-1', phone: '02188888888', isActive: true },
    { id: 'p-3', name: 'شرکت قند و شکر تهران', personGroupId: 'pg-1', phone: '02177777777', isActive: true },
    { id: 'p-4', name: 'فروشگاه بزرگ آریا', personGroupId: 'pg-2', phone: '09122222222', isActive: true }
  ],
  warehouses: [
    { id: 'w-1', name: 'انبار مرکزی مواد اولیه', code: 'W-01', isActive: true },
    { id: 'w-2', name: 'انبار اصلی محصولات نهایی', code: 'W-02', isActive: true }
  ],
  productUnits: [
    { id: 'u-1', name: 'کیلوگرم', secondaryName: 'گرم', ratio: 1000 },
    { id: 'u-2', name: 'لیتر', secondaryName: 'سی‌سی', ratio: 1000 },
    { id: 'u-3', name: 'کارتن', secondaryName: 'عدد', ratio: 24 },
    { id: 'u-4', name: 'متر', secondaryName: 'سانتی‌متر', ratio: 100 },
    { id: 'u-5', name: 'کیسه', secondaryName: 'کیلوگرم', ratio: 50 }
  ],
  productGroups: [
    { id: 'g-1', name: 'مواد اولیه غذایی' },
    { id: 'g-2', name: 'ملزومات بسته‌بندی' },
    { id: 'g-3', name: 'محصولات تولیدی شیرینی' }
  ],
  productSubgroups: [
    { id: 'sg-1', categoryId: 'g-1', name: 'آرد و غلات' },
    { id: 'sg-2', categoryId: 'g-1', name: 'شیرین‌کننده‌ها و روغن' },
    { id: 'sg-3', categoryId: 'g-2', name: 'کارتن و جعبه مقوایی' },
    { id: 'sg-4', categoryId: 'g-3', name: 'کیک و کلوچه' }
  ],
  products: [
    {
      id: 'prod-1',
      serial: 'PRD-1001',
      name: 'آرد نول قنادی',
      categoryId: 'g-1',
      subcategoryId: 'sg-1',
      unitId: 'u-1',
      initialStock: 500, // 500 kg
      minStock: 200,
      isActive: true,
      description: 'آرد درجه یک سبوس‌گیری شده مخصوص پای و نان خامه‌ای'
    },
    {
      id: 'prod-2',
      serial: 'PRD-1002',
      name: 'شکر سفید دانه ریز',
      categoryId: 'g-1',
      subcategoryId: 'sg-2',
      unitId: 'u-1',
      initialStock: 300, // 300 kg
      minStock: 100,
      isActive: true,
      description: 'شکر تصفیه شده بسته‌بندی ۵۰ کیلویی'
    },
    {
      id: 'prod-3',
      serial: 'PRD-1003',
      name: 'روغن کره‌ای تخمیری',
      categoryId: 'g-1',
      subcategoryId: 'sg-2',
      unitId: 'u-2',
      initialStock: 150, // 150 Liters
      minStock: 50,
      isActive: true,
      description: 'روغن جامد طعم کره‌ای برای شیرینی سنتی'
    },
    {
      id: 'prod-4',
      serial: 'PRD-2001',
      name: 'کارتن سایز ۳ فانتزی',
      categoryId: 'g-2',
      subcategoryId: 'sg-3',
      unitId: 'u-3',
      initialStock: 80, // 80 cartons (each carton has 24 pieces)
      minStock: 30,
      isActive: true,
      description: 'کارتن لمینتی طرح‌دار مناسب برای کیک اسفنجی'
    },
    {
      id: 'prod-5',
      serial: 'PRD-3001',
      name: 'کیک اسفنجی وانیلی طلایی',
      categoryId: 'g-3',
      subcategoryId: 'sg-4',
      unitId: 'u-3',
      initialStock: 15, // 15 cartons (under minStock 50, should be highlighted red!)
      minStock: 50,
      isActive: true,
      description: 'محصول نهایی کیک اسفنجی با مغز خامه و طعم وانیل طبیعی'
    },
    {
      id: 'prod-6',
      serial: 'PRD-1004',
      name: 'آرت خشخاش سیاه (غیرفعال)',
      categoryId: 'g-1',
      subcategoryId: 'sg-1',
      unitId: 'u-1',
      initialStock: 5,
      minStock: 20,
      isActive: false,
      description: 'دیگر تامین نمی‌شود و قدیمی است'
    }
  ],
  formulas: [
    {
      id: 'f-1',
      name: 'فرمول تولید کیک وانیل طلایی (دسته‌ای)',
      targetProductId: 'prod-5',
      targetProductQty: 2, // outputs 2 cartons
      targetProductUnitType: 'primary',
      comments: 'توجه: آرد نول باید دو بار الک شود و دمای روغن متعادل باشد تا پف کیک مناسب شود.',
      ingredients: [
        { productId: 'prod-1', qty: 15, unitType: 'primary', comment: 'آرد نول باید کاملا خشک باشد' }, // 15 kg
        { productId: 'prod-2', qty: 8, unitType: 'primary', comment: 'شکر ترجیحا دانه ریز' }, // 8 kg
        { productId: 'prod-3', qty: 2.5, unitType: 'primary', comment: 'روغن ذوب شده ولرم' }, // 2.5 Liters
        { productId: 'prod-4', qty: 2, unitType: 'primary', comment: 'کارتن‌های بسته‌بندی نهایی محصول' } // 2 Cartons
      ]
    }
  ],
  goodsReceipts: [
    // Pre-filled sample manual entries
    {
      id: 'gr-1',
      invoiceNo: '10041',
      date: '2026-06-01',
      personId: 'p-2', // Alborz Flour
      warehouseId: 'w-1',
      notes: 'ورود آرد نول جدید به صورت تستی کیفیت بالا',
      items: [
        { productId: 'prod-1', qty: 100, price: 42000, unitType: 'primary' } // 100 kg
      ]
    },
    {
      id: 'gr-2',
      invoiceNo: '10042',
      date: '2026-06-03',
      personId: 'p-3', // Sugars
      warehouseId: 'w-1',
      notes: 'خرید توافقی شکر سفید',
      items: [
        { productId: 'prod-2', qty: 40000, price: 380, unitType: 'secondary' } // 40,000 grams = 40 kg
      ]
    }
  ],
  goodsIssues: [
    {
      id: 'gi-1',
      invoiceNo: '20011',
      date: '2026-06-05',
      personId: 'p-4', // Arya Store
      warehouseId: 'w-2',
      notes: 'ارسال فوری بار محصولات سوپرمارکتی',
      items: [
        { productId: 'prod-5', qty: 3, price: 180000, unitType: 'primary' } // 3 cartons
      ]
    }
  ],
  productionLogs: [
    {
      id: 'pl-1',
      formulaId: 'f-1',
      date: '2026-06-04',
      qty: 4, // 4 cartons produced
      unitType: 'primary',
      notes: 'تولید مرتبه اول شیفت صبح فر‌ها',
      ingredientsUsed: [
        { productId: 'prod-1', qty: 30, unitType: 'primary', comment: 'الک شده' }, // 30 kg
        { productId: 'prod-2', qty: 16, unitType: 'primary', comment: 'دانه ریز لیمویی' }, // 16 kg
        { productId: 'prod-3', qty: 5, unitType: 'primary', comment: 'کیفیت مناسب' }, // 5 Liters
        { productId: 'prod-4', qty: 4, unitType: 'primary', comment: 'آماده سازی قبل پخت' } // 4 Cartons
      ]
    }
  ]
};

// Key in local storage
const LOCAL_STORAGE_KEY = 'arya_inventory_state';

// Load state of applet
export function loadAppState(): AppState {
  try {
    const val = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!val) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_STATE));
      return { ...DEFAULT_STATE };
    }
    const state = JSON.parse(val);
    // Assure key collections exist
    return {
      personGroups: state.personGroups || [],
      persons: state.persons || [],
      warehouses: state.warehouses || [],
      productUnits: state.productUnits || [],
      productGroups: state.productGroups || [],
      productSubgroups: state.productSubgroups || [],
      products: state.products || [],
      formulas: state.formulas || [],
      goodsReceipts: state.goodsReceipts || [],
      goodsIssues: state.goodsIssues || [],
      productionLogs: state.productionLogs || []
    };
  } catch (e) {
    console.error('Error loading state from localStorage:', e);
    return { ...DEFAULT_STATE };
  }
}

// Save state
export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Error saving state to localStorage:', e);
  }
}

// Utility to calculate real current stock of a product normalized to Primary unit
export function getProductStock(product: Product, state: AppState): number {
  const pUnit = state.productUnits.find(u => u.id === product.unitId);
  const ratio = pUnit?.ratio || 1;

  // 1. Initial Stock
  let stock = product.initialStock;

  // 2. Add manual Goods Receipts (excluding Initial Stock completely, as per requirement)
  for (const gr of state.goodsReceipts) {
    for (const item of gr.items) {
      if (item.productId === product.id) {
        if (item.unitType === 'primary') {
          stock += item.qty;
        } else {
          stock += item.qty / ratio;
        }
      }
    }
  }

  // 3. Subtract manual Goods Issues
  for (const gi of state.goodsIssues) {
    for (const item of gi.items) {
      if (item.productId === product.id) {
        if (item.unitType === 'primary') {
          stock -= item.qty;
        } else {
          stock -= item.qty / ratio;
        }
      }
    }
  }

  // 4. Add Production outputs (if this product is produced)
  for (const log of state.productionLogs) {
    const formula = state.formulas.find(f => f.id === log.formulaId);
    if (formula && formula.targetProductId === product.id) {
      // The log records exactly how much targetProduct was produced
      if (log.unitType === 'primary') {
        stock += log.qty;
      } else {
        const prodUnit = state.productUnits.find(u => u.id === product.unitId);
        const pRatio = prodUnit?.ratio || 1;
        stock += log.qty / pRatio;
      }
    }
  }

  // 5. Subtract Production ingredients used
  for (const log of state.productionLogs) {
    for (const ing of log.ingredientsUsed) {
      if (ing.productId === product.id) {
        if (ing.unitType === 'primary') {
          stock -= ing.qty;
        } else {
          stock -= ing.qty / ratio;
        }
      }
    }
  }

  return stock;
}

// Helper to convert qty from specified unit (primary/secondary) to primary unit value
export function convertToPrimaryQty(qty: number, unitType: 'primary' | 'secondary', unit: ProductUnit | undefined): number {
  if (unitType === 'primary' || !unit || !unit.ratio) {
    return qty;
  }
  return qty / unit.ratio;
}

// Helper to format a quantity using primary and/or secondary units.
// E.g., if ratio = 1000 and total primary = 2.5, returns "2 کیلوگرم و 500 گرم" or similar
export function formatProductQty(primaryQty: number, unit: ProductUnit | undefined): string {
  if (!unit) return primaryQty.toFixed(1);
  if (!unit.secondaryName || !unit.ratio) {
    return `${formatNumberPersian(parseFloat(primaryQty.toFixed(2)))} ${unit.name}`;
  }

  const primaryWhole = Math.floor(primaryQty);
  const remainingFraction = primaryQty - primaryWhole;
  const secondaryValue = Math.round(remainingFraction * unit.ratio);

  if (primaryWhole > 0 && secondaryValue > 0) {
    return `${formatNumberPersian(primaryWhole)} ${unit.name} و ${formatNumberPersian(secondaryValue)} ${unit.secondaryName}`;
  } else if (primaryWhole > 0) {
    return `${formatNumberPersian(primaryWhole)} ${unit.name}`;
  } else {
    return `${formatNumberPersian(secondaryValue)} ${unit.secondaryName}`;
  }
}
