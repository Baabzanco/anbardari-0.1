/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from 'react';
import { AppState, ProductionLog, Formula, Product } from '../types';
import { 
  Plus, Eye, Trash2, Edit2, Check, X, Award, Settings, Layers, Info, Save, FileText, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { toJalali, todayJalali, formatNumberPersian, toPersianDigits, jalaliStringToGregorianStr } from '../utils/jalali';
import { getProductStock, formatProductQty } from '../utils/storage';

interface ProductionPanelProps {
  state: AppState;
  onChange: (newState: AppState) => void;
}

export default function ProductionPanel({ state, onChange }: ProductionPanelProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewLog, setViewLog] = useState<ProductionLog | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);

  // Form Fields
  const [prodFormulaId, setProdFormulaId] = useState('');
  const [prodQty, setProdQty] = useState('');
  const [prodDate, setProdDate] = useState(todayJalali());
  const [prodNotes, setProdNotes] = useState('');

  const [simulationWarning, setSimulationWarning] = useState<string[]>([]);

  // Get Formula Name
  const getFormulaName = (id: string) => state.formulas.find(f => f.id === id)?.name || 'فرمول نامشخص';

  // Watch Formula and Quantity to calculate expected ingredient requirements
  const selectedFormula = state.formulas.find(f => f.id === prodFormulaId);
  
  // Calculate multiplier
  let multiplier = 0;
  if (selectedFormula && prodQty && Number(prodQty) > 0) {
    const targetBaseQty = selectedFormula.targetProductQty || 1;
    multiplier = parseFloat(prodQty) / targetBaseQty;
  }

  // Handle ingredient stock simulations & warnings
  const handleFormulaSelectAndCalc = (formulaId: string, inputQty: string) => {
    setProdFormulaId(formulaId);
    setProdQty(inputQty);
    
    const formula = state.formulas.find(f => f.id === formulaId);
    const qtyNum = parseFloat(inputQty);
    if (!formula || isNaN(qtyNum) || qtyNum <= 0) {
      setSimulationWarning([]);
      return;
    }

    const mult = qtyNum / (formula.targetProductQty || 1);
    const warnings: string[] = [];

    formula.ingredients.forEach(ing => {
      const pr = state.products.find(p => p.id === ing.productId);
      if (pr) {
        const requiredQty = ing.qty * mult;
        const currentStock = getProductStock(pr, state);
        
        // Convert required qty if it's secondary unit
        const ingUnit = state.productUnits.find(u => u.id === pr.unitId);
        const rRatio = ingUnit?.ratio || 1;
        const requiredQtyPrimary = ing.unitType === 'primary' ? requiredQty : (requiredQty / rRatio);

        if (currentStock < requiredQtyPrimary) {
          const diff = requiredQtyPrimary - currentStock;
          warnings.push(
            `کمبود کالا: مابه التفاوت ${parseFloat(diff.toFixed(2))} ${ingUnit?.name} کاستی شدید در موجودی کالا «${pr.name}» وجود دارد!`
          );
        }
      }
    });

    setSimulationWarning(warnings);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingLogId(null);
    setProdFormulaId('');
    setProdQty('');
    setProdNotes('');
    setProdDate(todayJalali());
    setSimulationWarning([]);
  };

  const handleEditLog = (log: ProductionLog) => {
    setEditingLogId(log.id);
    setProdFormulaId(log.formulaId);
    setProdQty(log.qty.toString());
    setProdDate(toJalali(log.date));
    setProdNotes(log.notes || '');
    setIsModalOpen(true);
  };

  const handleDeleteLog = (logId: string) => {
    if (confirm('آیا مطمئن هستید که می‌خواهید فرآیند تولید انتخابی را حذف کنید؟ با این کار موجودی کالاها اصلاح می‌شود.')) {
      const filtered = state.productionLogs.filter(pl => pl.id !== logId);
      onChange({ ...state, productionLogs: filtered });
    }
  };

  const handleSaveProduction = (e: FormEvent) => {
    e.preventDefault();
    if (!prodFormulaId || !prodQty || Number(prodQty) <= 0) {
      alert('لطفاً فرمول تولید و مقدار درخواستی را مشخص کنید.');
      return;
    }

    const formula = state.formulas.find(f => f.id === prodFormulaId);
    if (!formula) return;

    const qtyNum = parseFloat(prodQty);
    const mult = qtyNum / (formula.targetProductQty || 1);
    const gDate = jalaliStringToGregorianStr(prodDate);

    // Build the list of actual ingredients used based on formula multipliers
    const ingredientsUsed = formula.ingredients.map(ing => ({
      productId: ing.productId,
      qty: ing.qty * mult,
      unitType: ing.unitType,
      comment: ing.comment
    }));

    if (editingLogId) {
      // Edit mode
      const updated = state.productionLogs.map(log => {
        if (log.id === editingLogId) {
          return {
            ...log,
            formulaId: prodFormulaId,
            date: gDate,
            qty: qtyNum,
            unitType: formula.targetProductUnitType,
            notes: prodNotes.trim() || undefined,
            ingredientsUsed
          };
        }
        return log;
      });
      onChange({ ...state, productionLogs: updated });
    } else {
      // Creation mode
      const newLog: ProductionLog = {
        id: `pl-${Date.now()}`,
        formulaId: prodFormulaId,
        date: gDate,
        qty: qtyNum,
        unitType: formula.targetProductUnitType,
        notes: prodNotes.trim() || undefined,
        ingredientsUsed
      };
      onChange({
        ...state,
        productionLogs: [newLog, ...state.productionLogs]
      });
    }

    handleCloseModal();
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-stone-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">فرآیند و ثبت دستور تولید کالا</h2>
          <p className="text-xs text-stone-500 mt-1">با انتخاب فرمول‌ها و مشخص کردن تناژ، سیستم به طور خودکار مواد مصرفی را از انبار کسر و به تولیدات نهایی اضافه خواهد کرد.</p>
        </div>

        <button
          onClick={() => {
            setEditingLogId(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-950 text-white font-bold text-xs rounded-xl cursor-pointer transition-all shadow-md shadow-rose-900/10"
        >
          <Plus className="w-4 h-4" />
          <span>ثبت سفارش تولید جدید</span>
        </button>
      </div>

      {/* Production Logs List */}
      <div className="bg-white border border-stone-200/85 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex items-center justify-between">
          <h3 className="font-bold text-stone-900 text-sm">لیست عملیات‌های تولید انجام شده</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-250 text-stone-600 text-[11px] font-bold">
                <th className="p-3.5 text-center">ردیف</th>
                <th className="p-3.5">فرمول تولید مبدا</th>
                <th className="p-3.5">محصول تولید شده نهایی</th>
                <th className="p-3.5">تاریخ انجام تولید</th>
                <th className="p-3.5 text-center">حجم / مقدار تولید شده</th>
                <th className="p-3.5">یادداشت کلی تولید</th>
                <th className="p-3.5 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
              {state.productionLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-stone-400 font-semibold">هیچ عملیات تولیدی تا به حال صادر نشده است.</td>
                </tr>
              ) : (
                state.productionLogs.map((log, index) => {
                  const formula = state.formulas.find(f => f.id === log.formulaId);
                  const targetPr = state.products.find(p => p.id === formula?.targetProductId);
                  const targetUnit = state.productUnits.find(u => u.id === targetPr?.unitId);
                  const tuName = log.unitType === 'primary' ? targetUnit?.name : (targetUnit?.secondaryName || targetUnit?.name);

                  return (
                    <tr key={log.id} className="hover:bg-stone-50/50">
                      <td className="p-3.5 text-center font-mono text-stone-500">
                        {toPersianDigits(index + 1)}
                      </td>
                      <td className="p-3.5 font-bold text-stone-900">
                        {formula?.name || 'فرمول حذف شده'}
                      </td>
                      <td className="p-3.5 font-medium text-stone-800">
                        {targetPr?.name} <span className="font-mono text-[10px] text-stone-400">({targetPr?.serial})</span>
                      </td>
                      <td className="p-3.5 font-mono">
                        {toJalali(log.date)}
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold text-emerald-800 text-sm">
                        {formatNumberPersian(log.qty)} {tuName}
                      </td>
                      <td className="p-3.5 text-stone-500 max-w-sm truncate">
                        {log.notes || '—'}
                      </td>
                      <td className="p-3.5 text-left">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewLog(log)}
                            className="bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-250/50 p-1.5 rounded-lg cursor-pointer"
                            title="مشاهده نسخه چاپی تولید"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleEditLog(log)}
                            className="bg-stone-50 hover:bg-rose-50 text-stone-600 hover:text-rose-900 border border-stone-250/50 p-1.5 rounded-lg cursor-pointer"
                            title="ویرایش سند تولید"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteLog(log.id)}
                            className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg cursor-pointer"
                            title="حذف کلی سند تولید"
                          >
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

      {/* POPUP ACTION: Add/Edit Production Order */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-2xl flex flex-col p-6 shadow-2xl relative">
            
            <button 
              onClick={handleCloseModal}
              className="absolute top-4 left-4 p-2 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-stone-900 border-b border-stone-100 pb-3 mb-4">
              {editingLogId ? 'ویرایش سند تولید صادر شده' : 'ثبت فرآيند سفارش پخت و تولید کالا جدید'}
            </h3>

            <form onSubmit={handleSaveProduction} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600 block">انتخاب فرمول ساخت کالا</label>
                  <select
                    value={prodFormulaId}
                    onChange={(e) => handleFormulaSelectAndCalc(e.target.value, prodQty)}
                    className="w-full px-2 py-2 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs"
                    required
                  >
                    <option value="">جستجو و انتخاب فرمول...</option>
                    {state.formulas.map(f => {
                      const targetPr = state.products.find(p => p.id === f.targetProductId);
                      return (
                        <option key={f.id} value={f.id}>
                          {f.name} (به محصول {targetPr?.name})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600 block">تناژ / مقدار تولید درخواستی</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      value={prodQty}
                      onChange={(e) => handleFormulaSelectAndCalc(prodFormulaId, e.target.value)}
                      placeholder="مانند: ۴"
                      className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 focus:outline-rose-900 rounded-lg text-xs font-mono text-center font-bold"
                      min="0.001"
                      step="any"
                      required
                    />
                    <div className="bg-stone-150 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-600 flex items-center justify-center">
                      {selectedFormula ? (
                        <span>
                          {
                            (() => {
                              const targetPr = state.products.find(p => p.id === selectedFormula.targetProductId);
                              const targetUnit = state.productUnits.find(u => u.id === targetPr?.unitId);
                              return selectedFormula.targetProductUnitType === 'primary' 
                                ? targetUnit?.name 
                                : (targetUnit?.secondaryName || targetUnit?.name);
                            })()
                          }
                        </span>
                      ) : 'واحد'}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600 block">تاریخ انجام سن فیزیکی تولید</label>
                  <input
                    type="text"
                    value={prodDate}
                    onChange={(e) => setProdDate(e.target.value)}
                    placeholder="1405/03/20"
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-mono text-center"
                    required
                  />
                </div>
              </div>

              {/* Expected ingredients display during order setup */}
              {selectedFormula && multiplier > 0 && (
                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <div className="text-[11px] font-bold text-stone-700 flex items-center justify-between pb-1 borders-b border-stone-200">
                    <span>محاسبه مواد مصرفی برای این حجم تولید (ضریب تبدیل {formatNumberPersian(parseFloat(multiplier.toFixed(2)))} برابر):</span>
                    <span className="text-[10px] text-stone-500">محاسبات آنی سیستمی فرآیند</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {selectedFormula.ingredients.map(ing => {
                      const ingProd = state.products.find(p => p.id === ing.productId);
                      const ingUnit = state.productUnits.find(u => u.id === ingProd?.unitId);
                      const iuName = ing.unitType === 'primary' ? ingUnit?.name : (ingUnit?.secondaryName || ingUnit?.name);
                      const totalNeeded = ing.qty * multiplier;

                      return (
                        <div key={ing.productId} className="flex justify-between items-center bg-white border border-stone-100 p-2 rounded-lg">
                          <span>{ingProd?.name}</span>
                          <span className="font-mono font-bold text-rose-900">{formatNumberPersian(parseFloat(totalNeeded.toFixed(2)))} {iuName}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Simulation warnings checks */}
              {simulationWarning.length > 0 && (
                <div className="bg-rose-50 border border-rose-100 p-3.5 rounded-xl space-y-1.5">
                  <span className="flex items-center gap-1.5 text-xs text-rose-950 font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-900 shrink-0" />
                    <span>هشدار کسری انبار کالاها:</span>
                  </span>
                  <div className="text-[10px] text-rose-900 space-y-1 list-none font-sans">
                    {simulationWarning.map((warn, wIdx) => (
                      <div key={wIdx}>• {warn}</div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">توضیجات و پیوست برای کل تولید</label>
                <textarea
                  value={prodNotes}
                  onChange={(e) => setProdNotes(e.target.value)}
                  placeholder="یادداشت‌های پخت، اسامی پرسنل سازنده شیفت، شماره دستگاه پخت پلاتین..."
                  rows={2}
                  className="w-full px-3 py-1.5 border border-stone-250 focus:outline-rose-900 rounded-xl text-xs text-right resize-none"
                />
              </div>

              {/* Footer controls */}
              <div className="flex gap-2 items-center justify-end pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-rose-900 hover:bg-rose-950 text-white font-bold text-xs rounded-lg cursor-pointer flex items-center gap-1.5 shadow-md shadow-rose-900/10"
                >
                  <Save className="w-4 h-4" />
                  <span>ثبت سند تولید</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP DETAIL VIEW: View production ingredients list details */}
      {viewLog && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-2xl flex flex-col p-6 shadow-2xl relative">
            
            <button 
              onClick={() => setViewLog(null)}
              className="absolute top-4 left-4 p-2 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Title details */}
            <div className="border-b border-stone-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-stone-900">سند دستور تولید کالا صادر شده</h3>
              <p className="text-[11px] text-stone-500 mt-0.5">مشخص کننده دقیق دستورالعمل ترکیب و مقادیر تحویلی کالاها</p>
            </div>

            {/* Header info */}
            {(() => {
              const f = state.formulas.find(f => f.id === viewLog.formulaId);
              const targetPr = state.products.find(p => p.id === f?.targetProductId);
              const targetUnit = state.productUnits.find(u => u.id === targetPr?.unitId);
              const tuName = viewLog.unitType === 'primary' ? targetUnit?.name : (targetUnit?.secondaryName || targetUnit?.name);

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 bg-stone-50 p-4 rounded-xl text-xs border border-stone-200/80 leading-relaxed">
                    <div className="space-y-1.5">
                      <div><strong>فرمول ساخت مبدا:</strong> {f?.name || 'نامشخص'}</div>
                      <div><strong>زمان ثبت تولید:</strong> {toJalali(viewLog.date)}</div>
                    </div>
                    <div className="space-y-1.5">
                      <div><strong>کالای خروجی نهایی:</strong> {targetPr?.name}</div>
                      <div>
                        <strong>حجم کل تولید انجام شده:</strong>{' '}
                        <span className="font-mono bg-emerald-50 text-emerald-800 px-2 py-0.5 border border-emerald-100 rounded font-bold">
                          {formatNumberPersian(viewLog.qty)} {tuName}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quantity of ingredients that should be delivered */}
                  <div className="border border-stone-200 rounded-xl overflow-hidden bg-white">
                    <div className="bg-stone-100 p-2.5 font-bold text-xs text-stone-700 border-b border-stone-200">
                      میزان اقلام مصرفی و تحویلی برای این سفارش تولید:
                    </div>
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="bg-stone-50 border-b border-stone-200 font-bold text-stone-600">
                          <th className="p-3 text-center">ردیف</th>
                          <th className="p-3">کد کالا</th>
                          <th className="p-3">نام ماده اولیه کالا</th>
                          <th className="p-3 text-center">میزان تحویل و کسر از انبار</th>
                          <th className="p-3">نکات فرمول مربوطه</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {viewLog.ingredientsUsed.map((ing, iIdx) => {
                          const pr = state.products.find(p => p.id === ing.productId);
                          const un = state.productUnits.find(u => u.id === pr?.unitId);
                          const iuTitle = ing.unitType === 'primary' ? un?.name : (un?.secondaryName || un?.name);

                          return (
                            <tr key={ing.productId} className="hover:bg-stone-50/50">
                              <td className="p-3 text-center font-mono text-stone-400">{toPersianDigits(iIdx+1)}</td>
                              <td className="p-3 font-mono font-bold text-stone-900">{toPersianDigits(pr?.serial || '')}</td>
                              <td className="p-3 font-semibold">{pr?.name}</td>
                              <td className="p-3 font-mono text-center font-bold text-rose-900 text-sm">
                                {formatNumberPersian(parseFloat(ing.qty.toFixed(2)))} {iuTitle}
                              </td>
                              <td className="p-3 text-stone-500 italic max-w-xs truncate">
                                {ing.comment || '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Overall logs recipe details comments */}
                  {f?.comments && (
                    <div className="p-3 bg-amber-50/40 rounded-xl border border-amber-100/40 text-stone-700 text-[11px] leading-relaxed">
                      <strong>دستورالعمل تولید کارگاهی فرمول ساخت:</strong> {f.comments}
                    </div>
                  )}

                  {viewLog.notes && (
                    <div className="p-3 bg-stone-100 rounded-xl border border-stone-100 text-stone-600 text-[11px] leading-relaxed">
                      <strong>یادداشت پیوستی ثبت شده در تولید:</strong> {viewLog.notes}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex justify-end pt-3 border-t border-stone-100 mt-4 select-none">
              <button
                type="button"
                onClick={() => setViewLog(null)}
                className="px-6 py-2 bg-stone-900 hover:bg-stone-950 text-white font-bold text-xs rounded-lg cursor-pointer transition-colors"
              >
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
