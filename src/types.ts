/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PersonGroup {
  id: string;
  name: string;
}

export interface Person {
  id: string;
  name: string;
  personGroupId: string;
  phone?: string;
  isActive: boolean;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

export interface ProductUnit {
  id: string;
  name: string;          // Primary unit name, e.g. "کیلوگرم" (Kilogram)
  secondaryName?: string; // Secondary unit name, e.g. "گرم" (Gram)
  ratio?: number;        // Conversion ratio: 1 Primary = Ratio Secondary (e.g. 1000)
}

export interface ProductGroup {
  id: string;
  name: string;
}

export interface ProductSubgroup {
  id: string;
  categoryId: string; // ProductGroup ID
  name: string;
}

export interface Product {
  id: string;
  serial: string;
  name: string;
  categoryId: string; // ProductGroup ID
  subcategoryId: string; // ProductSubgroup ID
  unitId: string; // ProductUnit ID
  initialStock: number; // Stored in Primary Unit
  minStock: number;     // Stored in Primary Unit
  isActive: boolean;
  description?: string;
}

export interface FormulaIngredient {
  productId: string;
  qty: number;           // Quantity in the specified unitType
  unitType: 'primary' | 'secondary';
  comment?: string;
}

export interface Formula {
  id: string;
  name: string;
  targetProductId: string; // Output product
  targetProductQty: number; // Output quantity
  targetProductUnitType: 'primary' | 'secondary';
  comments?: string;
  ingredients: FormulaIngredient[];
}

export interface GoodsReceiptItem {
  productId: string;
  qty: number;
  price: number;
  unitType: 'primary' | 'secondary';
}

export interface GoodsReceipt {
  id: string;
  invoiceNo: string;
  date: string; // ISO or YYYY-MM-DD
  personId: string; // "توسط شخص ..."
  warehouseId: string;
  notes?: string;
  items: GoodsReceiptItem[];
}

export interface GoodsIssueItem {
  productId: string;
  qty: number;
  price: number;
  unitType: 'primary' | 'secondary';
}

export interface GoodsIssue {
  id: string;
  invoiceNo: string;
  date: string; // ISO or YYYY-MM-DD
  personId: string;
  warehouseId: string;
  notes?: string;
  items: GoodsIssueItem[];
}

export interface ProductionLog {
  id: string;
  formulaId: string;
  date: string; // ISO or YYYY-MM-DD
  qty: number; // Quantity of target product produced
  unitType: 'primary' | 'secondary'; // Unit of production
  notes?: string;
  ingredientsUsed: {
    productId: string;
    qty: number;
    unitType: 'primary' | 'secondary';
    comment?: string;
  }[];
}

export interface AppState {
  personGroups: PersonGroup[];
  persons: Person[];
  warehouses: Warehouse[];
  productUnits: ProductUnit[];
  productGroups: ProductGroup[];
  productSubgroups: ProductSubgroup[];
  products: Product[];
  formulas: Formula[];
  goodsReceipts: GoodsReceipt[];
  goodsIssues: GoodsIssue[];
  productionLogs: ProductionLog[];
}
