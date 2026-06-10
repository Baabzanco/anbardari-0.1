/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from 'react';
import { AppState, ProductGroup, ProductSubgroup, Product, Formula, FormulaIngredient } from '../types';
import { 
  FolderPlus, FolderOpen, Package, Award, Plus, Trash2, Edit2, Check, HelpCircle, Save, Info, X
} from 'lucide-react';
import { formatNumberPersian, toPersianDigits } from '../utils/jalali';

interface ProductsPanelProps {
  state: AppState;
  onChange: (newState: AppState) => void;
}

type SubTab = 'groups' | 'subgroups' | 'products' | 'formulas';

export default function ProductsPanel({ state, onChange }: ProductsPanelProps) {
  const [activeTab, setActiveTab] = useState<SubTab>('groups');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states - Groups
  const [groupName, setGroupName] = useState('');

  // Form states - Subgroups
  const [subName, setSubName] = useState('');
  const [subCatId, setSubCatId] = useState('');

  // Form states - Products
  const [prodSerial, setProdSerial] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCatId, setProdCatId] = useState('');
  const [prodSubcatId, setProdSubcatId] = useState('');
  const [prodUnitId, setProdUnitId] = useState('');
  const [prodInitialStock, setProdInitialStock] = useState('');
  const [prodMinStock, setProdMinStock] = useState('');
  const [prodDesc, setProdDesc] = useState('');

  // Form states - Formulas (BOM)
  const [formulaName, setFormulaName] = useState('');
  const [formulaTargetId, setFormulaTargetId] = useState('');
  const [formulaTargetQty, setFormulaTargetQty] = useState('');
  const [formulaTargetUnitType, setFormulaTargetUnitType] = useState<'primary' | 'secondary'>('primary');
  const [formulaComments, setFormulaComments] = useState('');
  const [ingredients, setIngredients] = useState<FormulaIngredient[]>([]);

  // Ingredient picker temp states
  const [tempProdId, setTempProdId] = useState('');
  const [tempQty, setTempQty] = useState('');
  const [tempUnitType, setTempUnitType] = useState<'primary' | 'secondary'>('primary');
  const [tempComment, setTempComment] = useState('');

  // Save helper
  const updateState = (key: keyof AppState, data: any) => {
    onChange({
      ...state,
      [key]: data
    });
  };

  // Add category group
  const handleAddGroup = (e: FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const newGroup: ProductGroup = {
      id: `g-${Date.now()}`,
      name: groupName.trim()
    };
    updateState('productGroups', [...state.productGroups, newGroup]);
    setGroupName('');
  };

  // Add subgroup
  const handleAddSubgroup = (e: FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subCatId) return;
    const newSub: ProductSubgroup = {
      id: `sg-${Date.now()}`,
      categoryId: subCatId,
      name: subName.trim()
    };
    updateState('productSubgroups', [...state.productSubgroups, newSub]);
    setSubName('');
  };

  // Add Product
  const handleAddProduct = (e: FormEvent) => {
    e.preventDefault();
    if (!prodSerial.trim() || !prodName.trim() || !prodCatId || !prodSubcatId || !prodUnitId) return;
    
    // Check for duplicate serial
    if (state.products.some(p => p.serial.toUpperCase() === prodSerial.trim().toUpperCase())) {
      alert('این سریال کالا قبلاً ثبت شده است!');
      return;
    }

    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      serial: prodSerial.trim().toUpperCase(),
      name: prodName.trim(),
      categoryId: prodCatId,
      subcategoryId: prodSubcatId,
      unitId: prodUnitId,
      initialStock: parseFloat(prodInitialStock) || 0,
      minStock: parseFloat(prodMinStock) || 0,
      isActive: true,
      description: prodDesc.trim() || undefined
    };

    updateState('products', [...state.products, newProduct]);
    
    // Reset
    setProdSerial('');
    setProdName('');
    setProdInitialStock('');
    setProdMinStock('');
    setProdDesc('');
  };

  // Add Ingredient to current Formula list
  const handleAddTempIngredient = () => {
    if (!tempProdId || !tempQty || Number(tempQty) <= 0) return;
    
    // Prevent duplicate ingredient in the building formula
    if (ingredients.some(ing => ing.productId === tempProdId)) {
      alert('این کالا قبلاً به لیست فرمول افزوده شده است!');
      return;
    }

    const newIng: FormulaIngredient = {
      productId: tempProdId,
      qty: parseFloat(tempQty),
      unitType: tempUnitType,
      comment: tempComment.trim() || undefined
    };

    setIngredients([...ingredients, newIng]);
    setTempProdId('');
    setTempQty('');
    setTempUnitType('primary');
    setTempComment('');
  };

  const handleRemoveTempIngredient = (productId: string) => {
    setIngredients(ingredients.filter(ing => ing.productId !== productId));
  };

  // Create Formula (BOM)
  const handleSaveFormula = (e: FormEvent) => {
    e.preventDefault();
    if (!formulaName.trim() || !formulaTargetId || !formulaTargetQty || ingredients.length === 0) {
      alert('لطفاً نام فرمول، کالای خروجی و حداقل یک ماده اولیه را وارد کنید.');
      return;
    }

    const newFormula: Formula = {
      id: `f-${Date.now()}`,
      name: formulaName.trim(),
      targetProductId: formulaTargetId,
      targetProductQty: parseFloat(formulaTargetQty),
      targetProductUnitType: formulaTargetUnitType,
      comments: formulaComments.trim() || undefined,
      ingredients: [...ingredients]
    };

    updateState('formulas', [...state.formulas, newFormula]);

    // Reset formula state
    setFormulaName('');
    setFormulaTargetId('');
    setFormulaTargetQty('');
    setFormulaTargetUnitType('primary');
    setFormulaComments('');
    setIngredients([]);
  };

  // Deletions
  const handleDelete = (key: keyof AppState, id: string) => {
    if (confirm('آیا از حذف این مورد مطمئن هستید؟')) {
      const filtered = (state[key] as any[]).filter(item => item.id !== id);
      updateState(key, filtered);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-stone-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">تعاریف کالاها و فرمول‌های ساخت</h2>
          <p className="text-xs text-stone-500 mt-1 font-sans">گروه‌ها، زیرگروه‌ها، اطلاعات محصولات و کارت‌های ساخت فرآیندی را ویرایش و مهندسی کنید.</p>
        </div>

        {/* Sub-tabs menu */}
        <div className="flex bg-stone-100 p-0.5 rounded-xl border border-stone-200 select-none">
          <button
            onClick={() => { setActiveTab('groups'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'groups' ? 'bg-white text-rose-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>گروه کالاها</span>
          </button>
          <button
            onClick={() => { setActiveTab('subgroups'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'subgroups' ? 'bg-white text-rose-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>زیرگروه‌ها</span>
          </button>
          <button
            onClick={() => { setActiveTab('products'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'products' ? 'bg-white text-rose-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>تعریف کالاها</span>
          </button>
          <button
            onClick={() => { setActiveTab('formulas'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'formulas' ? 'bg-white text-rose-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>فرمول‌های ساخت (BOM)</span>
          </button>
        </div>
      </div>

      {/* 1. PRODUCT GROUPS / CATEGORIES */}
      {activeTab === 'groups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-stone-950 text-sm border-b border-stone-100 pb-2">تعریف گروه کالایی جدید</h3>
            <form onSubmit={handleAddGroup} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">نام گروه کالا</label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="مانند: مواد غذایی خام، لوازم بسته‌بندی"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs text-right transition-all"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت گروه کالا</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">لیست گروه‌های اصلی کالا</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-stone-55 border-b border-stone-200 text-stone-600 text-[11px] font-semibold">
                    <th className="p-3">ردیف</th>
                    <th className="p-3">عنوان گروه اصلی</th>
                    <th className="p-3 text-left animate-pulse">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {state.productGroups.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-stone-400">هیچ گروه کالایی تعریف نشده است.</td>
                    </tr>
                  ) : (
                    state.productGroups.map((g, i) => (
                      <tr key={g.id} className="hover:bg-stone-50/55">
                        <td className="p-3 font-mono text-stone-550">{toPersianDigits(i + 1)}</td>
                        <td className="p-3 font-semibold">
                          {editingId === g.id ? (
                            <input
                              type="text"
                              value={g.name}
                              onChange={(e) => {
                                const updated = state.productGroups.map(item => 
                                  item.id === g.id ? { ...item, name: e.target.value } : item
                                );
                                updateState('productGroups', updated);
                              }}
                              className="px-2 py-1 border border-stone-300 rounded text-xs bg-white text-right"
                            />
                          ) : g.name}
                        </td>
                        <td className="p-3 text-left">
                          <div className="flex items-center justify-end gap-1.5">
                            {editingId === g.id ? (
                              <button onClick={() => setEditingId(null)} className="text-emerald-700 hover:bg-emerald-50 p-1 rounded">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button onClick={() => setEditingId(g.id)} className="text-stone-600 hover:bg-stone-100 p-1.5 rounded-lg">
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button onClick={() => handleDelete('productGroups', g.id)} className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCT SUBGROUPS */}
      {activeTab === 'subgroups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-stone-950 text-sm border-b border-stone-100 pb-2">تعریف زیرگروه کالا</h3>
            <form onSubmit={handleAddSubgroup} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">گروه اصلی کالا</label>
                <select
                  value={subCatId}
                  onChange={(e) => setSubCatId(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs"
                  required
                >
                  <option value="">انتخاب گروه اصلی...</option>
                  {state.productGroups.map(pg => (
                    <option key={pg.id} value={pg.id}>{pg.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">نام زیرگروه</label>
                <input
                  type="text"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="مانند: آردها، کارتن‌ها و مقوا"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs text-right transition-all"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت زیرگروه کالا</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">لیست زیرگروه‌های کالایی</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-stone-55 border-b border-stone-200 text-stone-600 text-[11px] font-semibold">
                    <th className="p-3">ردیف</th>
                    <th className="p-3">نام زیرگروه</th>
                    <th className="p-3">متعلق به گروه اصلی</th>
                    <th className="p-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {state.productSubgroups.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-stone-400">هیچ زیرگروه کالایی تعریف نشده است.</td>
                    </tr>
                  ) : (
                    state.productSubgroups.map((sg, i) => {
                      const parent = state.productGroups.find(g => g.id === sg.categoryId);
                      return (
                        <tr key={sg.id} className="hover:bg-stone-50/50">
                          <td className="p-3 font-mono text-stone-500">{toPersianDigits(i + 1)}</td>
                          <td className="p-3 font-medium">
                            {editingId === sg.id ? (
                              <input
                                type="text"
                                value={sg.name}
                                onChange={(e) => {
                                  const updated = state.productSubgroups.map(item => 
                                    item.id === sg.id ? { ...item, name: e.target.value } : item
                                  );
                                  updateState('productSubgroups', updated);
                                }}
                                className="px-2 py-1 border border-stone-300 rounded text-xs text-right bg-white"
                              />
                            ) : sg.name}
                          </td>
                          <td className="p-3 text-stone-500 font-medium">
                            {editingId === sg.id ? (
                              <select
                                value={sg.categoryId}
                                onChange={(e) => {
                                  const updated = state.productSubgroups.map(item => 
                                    item.id === sg.id ? { ...item, categoryId: e.target.value } : item
                                  );
                                  updateState('productSubgroups', updated);
                                }}
                                className="px-2 py-1 border border-stone-300 rounded text-xs bg-white"
                              >
                                {state.productGroups.map(pg => (
                                  <option key={pg.id} value={pg.id}>{pg.name}</option>
                                ))}
                              </select>
                            ) : parent?.name || 'نامشخص'}
                          </td>
                          <td className="p-3 text-left">
                            <div className="flex items-center justify-end gap-1.5">
                              {editingId === sg.id ? (
                                <button onClick={() => setEditingId(null)} className="text-emerald-700 hover:bg-emerald-50 p-1 rounded">
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button onClick={() => setEditingId(sg.id)} className="text-stone-600 hover:bg-stone-100 p-1.5 rounded-lg">
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button onClick={() => handleDelete('productSubgroups', sg.id)} className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg animate-pulse-once">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. PRODUCTS SETUP */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          <div className="bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4 lg:col-span-1">
            <h3 className="font-bold text-stone-950 text-sm border-b border-stone-100 pb-2">تعریف کالای جدید</h3>
            <form onSubmit={handleAddProduct} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">سریال / کد انحصاری کالا</label>
                <input
                  type="text"
                  value={prodSerial}
                  onChange={(e) => setProdSerial(e.target.value)}
                  placeholder="مانند: PRD-1002"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs font-mono text-left"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">عنوان کامل کالا</label>
                <input
                  type="text"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="مانند: آرد نول البرز کیسه‌ای"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs text-right"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">گروه کالا</label>
                <select
                  value={prodCatId}
                  onChange={(e) => {
                    setProdCatId(e.target.value);
                    setProdSubcatId(''); // Reset subcategory
                  }}
                  className="w-full px-2 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs"
                  required
                >
                  <option value="">انتخاب گروه...</option>
                  {state.productGroups.map(pg => (
                    <option key={pg.id} value={pg.id}>{pg.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">زیرگروه کالا</label>
                <select
                  value={prodSubcatId}
                  onChange={(e) => setProdSubcatId(e.target.value)}
                  className="w-full px-2 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs"
                  required
                  disabled={!prodCatId}
                >
                  <option value="">انتخاب زیرگروه...</option>
                  {state.productSubgroups
                    .filter(sg => sg.categoryId === prodCatId)
                    .map(sg => (
                      <option key={sg.id} value={sg.id}>{sg.name}</option>
                    ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">واحد سنجش کالا</label>
                <select
                  value={prodUnitId}
                  onChange={(e) => setProdUnitId(e.target.value)}
                  className="w-full px-2 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs"
                  required
                >
                  <option value="">انتخاب واحد کالا...</option>
                  {state.productUnits.map(pu => (
                    <option key={pu.id} value={pu.id}>
                      {pu.name} {pu.secondaryName ? `(قابل تبدیل به ${pu.secondaryName})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600">موجودی اولیه</label>
                  <input
                    type="number"
                    value={prodInitialStock}
                    onChange={(e) => setProdInitialStock(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs font-mono text-center"
                    min="0"
                    step="any"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600">حداقل موجودی</label>
                  <input
                    type="number"
                    value={prodMinStock}
                    onChange={(e) => setProdMinStock(e.target.value)}
                    placeholder="20"
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs font-mono text-center"
                    min="0"
                    step="any"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">توضیحات تکمیلی (اختیاری)</label>
                <textarea
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="سایر مشخصات کالا..."
                  rows={2}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs text-right resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت و ذخیره کالا</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-3 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">لیست کل کالاها</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-stone-55 border-b border-stone-200 text-stone-600 text-[11px] font-semibold">
                    <th className="p-3">ردیف</th>
                    <th className="p-3">سریال کالا</th>
                    <th className="p-3">نام و شرح کالا</th>
                    <th className="p-3">گروه / زیرگروه</th>
                    <th className="p-3">واحد مبنا</th>
                    <th className="p-3">موجودی اولیه اولیه</th>
                    <th className="p-3">حداقل مجاز</th>
                    <th className="p-3">وضعیت</th>
                    <th className="p-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {state.products.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-stone-400">هیچ کالایی تعریف نشده است.</td>
                    </tr>
                  ) : (
                    state.products.map((p, i) => {
                      const group = state.productGroups.find(g => g.id === p.categoryId);
                      const sub = state.productSubgroups.find(s => s.id === p.subcategoryId);
                      const unit = state.productUnits.find(u => u.id === p.unitId);

                      return (
                        <tr key={p.id} className={`hover:bg-stone-50/50 ${!p.isActive ? 'bg-stone-50/50 text-stone-400' : ''}`}>
                          <td className="p-3 font-mono text-stone-500">{toPersianDigits(i + 1)}</td>
                          <td className="p-3 font-mono text-stone-900 font-bold">{toPersianDigits(p.serial)}</td>
                          <td className="p-3">
                            <div className="font-semibold text-stone-900">{p.name}</div>
                            {p.description && <div className="text-[10px] text-stone-400 mt-0.5">{p.description}</div>}
                          </td>
                          <td className="p-3">
                            <span className="text-stone-700">{group?.name || '—'}</span>
                            <span className="text-stone-400 mx-1">/</span>
                            <span className="text-stone-500 text-[11px]">{sub?.name || '—'}</span>
                          </td>
                          <td className="p-3 text-stone-600 font-medium">
                            {unit?.name} {unit?.secondaryName ? `(معادل ${formatNumberPersian(unit.ratio)} ${unit.secondaryName})` : ''}
                          </td>
                          <td className="p-3 font-mono text-stone-800 text-center">{formatNumberPersian(p.initialStock)}</td>
                          <td className="p-3 font-mono text-stone-500 text-center">{formatNumberPersian(p.minStock)}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => {
                                const updated = state.products.map(item => 
                                  item.id === p.id ? { ...item, isActive: !item.isActive } : item
                                );
                                updateState('products', updated);
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                                p.isActive 
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                                  : 'bg-stone-200 text-stone-600'
                              }`}
                            >
                              {p.isActive ? 'فعال' : 'غیرفعال'}
                            </button>
                          </td>
                          <td className="p-3 text-left">
                            <button onClick={() => handleDelete('products', p.id)} className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg transition-all">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. BILL OF MATERIALS (FORMULAS) */}
      {activeTab === 'formulas' && (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
          {/* Quick Add BOM Builder */}
          <div className="xl:col-span-2 bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4">
            <div className="border-b border-stone-100 pb-2">
              <h3 className="font-bold text-stone-900 text-sm">تعریف کارت نویسی فرمول تولید (BOM)</h3>
              <p className="text-[10px] text-stone-400 mt-0.5">ترکیب مواد اولیه و نیمه ساخته برای تولید خروجی مشخص کالا</p>
            </div>

            <form onSubmit={handleSaveFormula} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">عنوان فرمول ساخت</label>
                <input
                  type="text"
                  value={formulaName}
                  onChange={(e) => setFormulaName(e.target.value)}
                  placeholder="مانند: فرمول پخت شیرینی دانمارکی بهمن‌ماه"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600">محصول نهایی خروجی</label>
                  <select
                    value={formulaTargetId}
                    onChange={(e) => setFormulaTargetId(e.target.value)}
                    className="w-full px-2 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs"
                    required
                  >
                    <option value="">انتخاب محصول...</option>
                    {state.products.filter(p => p.isActive).map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.serial})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600">میزان خروجی استاندارد</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      value={formulaTargetQty}
                      onChange={(e) => setFormulaTargetQty(e.target.value)}
                      placeholder="۱"
                      className="w-full px-2 py-1.5 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs font-mono text-center"
                      min="0.001"
                      step="any"
                      required
                    />
                    <select
                      value={formulaTargetUnitType}
                      onChange={(e) => setFormulaTargetUnitType(e.target.value as 'primary' | 'secondary')}
                      className="px-2 py-1.5 bg-stone-50 border border-stone-200 focus:outline-none rounded-lg text-xs"
                    >
                      <option value="primary">اصلی</option>
                      <option value="secondary">فرعی</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Ingredients builder segment */}
              <div className="bg-stone-50 p-3 rounded-lg border border-stone-200/50 space-y-3">
                <div className="text-[11px] font-bold text-stone-800">افزودن مواد اولیه مصرفی:</div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <select
                      value={tempProdId}
                      onChange={(e) => setTempProdId(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-stone-200 rounded-md text-xs"
                    >
                      <option value="">انتخاب کالا...</option>
                      {state.products.filter(p => p.isActive).map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.serial})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        value={tempQty}
                        onChange={(e) => setTempQty(e.target.value)}
                        placeholder="مقدار"
                        className="w-full px-2 py-1 bg-white border border-stone-200 rounded-md text-xs font-mono text-center"
                        min="0.001"
                        step="any"
                      />
                      <select
                        value={tempUnitType}
                        onChange={(e) => setTempUnitType(e.target.value as 'primary' | 'secondary')}
                        className="px-1 bg-white border border-stone-200 rounded-md text-[10px]"
                      >
                        <option value="primary">اصلی</option>
                        <option value="secondary">فرعی</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempComment}
                    onChange={(e) => setTempComment(e.target.value)}
                    placeholder="توضیحات اختیاری کالا در فرمول..."
                    className="w-full px-2 py-1 bg-white border border-stone-200 rounded-md text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddTempIngredient}
                    className="px-3 py-1 bg-stone-800 hover:bg-stone-900 text-white font-medium text-xs rounded-md cursor-pointer shrink-0"
                  >
                    افزودن کالا
                  </button>
                </div>

                {/* Temp ingredient list view */}
                {ingredients.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-stone-200">
                    <div className="text-[10px] text-stone-500">لیست مواد اولیه کنونی:</div>
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {ingredients.map(ing => {
                        const itemProd = state.products.find(p => p.id === ing.productId);
                        const itemUnit = state.productUnits.find(u => u.id === itemProd?.unitId);
                        const uName = ing.unitType === 'primary' ? itemUnit?.name : (itemUnit?.secondaryName || itemUnit?.name);
                        return (
                          <div key={ing.productId} className="flex items-center justify-between bg-white px-2 py-1 rounded border border-stone-100 text-[11px]">
                            <div className="truncate">
                              <span className="font-semibold text-stone-900">{itemProd?.name}</span>
                              <span className="text-stone-500 font-mono text-[10px] mx-1">({itemProd?.serial})</span>
                              {ing.comment && <span className="text-stone-400 text-[10px]"> - {ing.comment}</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-rose-900">{formatNumberPersian(ing.qty)} {uName}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveTempIngredient(ing.productId)}
                                className="text-stone-400 hover:text-rose-950 hover:bg-rose-50 rounded"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">دستورالعمل کلی تولید (کامنت کل فرمول)</label>
                <textarea
                  value={formulaComments}
                  onChange={(e) => setFormulaComments(e.target.value)}
                  placeholder="دستورالعمل‌های کلی پخت، تنظیمات کوره، نکات بهداشتی و ایمنی..."
                  rows={2}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs text-right resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-rose-900 hover:bg-rose-950 text-white font-bold text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-rose-900/10"
              >
                <Save className="w-4 h-4" />
                <span>ثبت نهایی فرمول ساخت</span>
              </button>
            </form>
          </div>

          <div className="xl:col-span-3 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden space-y-4 p-4">
            <h3 className="font-bold text-stone-900 text-sm border-b border-stone-100 pb-2">فرمول‌های ساخت فعال سیستم</h3>
            <div className="space-y-3.5">
              {state.formulas.length === 0 ? (
                <div className="p-8 text-center text-stone-400 text-xs">هیچ فرمول ساختی ثبت نشده است.</div>
              ) : (
                state.formulas.map((form) => {
                  const targetPr = state.products.find(p => p.id === form.targetProductId);
                  const targetUnit = state.productUnits.find(u => u.id === targetPr?.unitId);
                  const tuName = form.targetProductUnitType === 'primary' ? targetUnit?.name : (targetUnit?.secondaryName || targetUnit?.name);

                  return (
                    <div key={form.id} className="border border-stone-200/70 rounded-xl p-4 bg-stone-50/50 hover:translate-y-[-1px] transition-all">
                      <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
                        <div>
                          <h4 className="font-bold text-stone-900 text-sm">{form.name}</h4>
                          <span className="inline-flex items-center gap-1.5 text-xs text-stone-500 mt-1">
                            <span className="font-semibold text-rose-900">محصول نهایی:</span>
                            <span>{targetPr?.name}</span>
                            <span className="font-mono text-[10px] text-stone-400">({targetPr?.serial})</span>
                            <span className="mx-1">|</span>
                            <span className="font-semibold text-rose-900">حجم دسته تولید:</span>
                            <span className="font-mono">{formatNumberPersian(form.targetProductQty)} {tuName}</span>
                          </span>
                        </div>
                        <button
                          onClick={() => handleDelete('formulas', form.id)}
                          className="text-stone-400 hover:text-rose-900 hover:bg-rose-100/50 p-1.5 rounded transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="py-2.5">
                        <div className="text-[10px] font-bold text-stone-500 mb-1.5">مواد اولیه مصرفی فرمول منبع:</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {form.ingredients.map(ing => {
                            const ingPr = state.products.find(p => p.id === ing.productId);
                            const ingUnit = state.productUnits.find(u => u.id === ingPr?.unitId);
                            const iuName = ing.unitType === 'primary' ? ingUnit?.name : (ingUnit?.secondaryName || ingUnit?.name);

                            return (
                              <div key={ing.productId} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-stone-100">
                                <div>
                                  <span className="text-stone-800 font-semibold">{ingPr?.name}</span>
                                  {ing.comment && <div className="text-[10px] text-stone-400 mt-0.5">{ing.comment}</div>}
                                </div>
                                <span className="font-mono text-stone-600 font-medium">
                                  {formatNumberPersian(ing.qty)} {iuName}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {form.comments && (
                        <div className="mt-2.5 p-2 bg-rose-50/40 rounded-lg border border-rose-100/30 flex gap-2 text-rose-950 text-[11px]">
                          <Info className="w-3.5 h-3.5 shrink-0" />
                          <div className="leading-relaxed">
                            <span className="font-bold">دستورالعمل کارگاه:</span> {form.comments}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
