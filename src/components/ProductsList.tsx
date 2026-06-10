/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AppState, Product } from '../types';
import { 
  Search, Eye, EyeOff, AlertTriangle, CheckCircle, HelpCircle, ArrowUpDown, Filter
} from 'lucide-react';
import { getProductStock, formatProductQty } from '../utils/storage';
import { formatNumberPersian, toPersianDigits } from '../utils/jalali';

interface ProductsListProps {
  state: AppState;
}

export default function ProductsList({ state }: ProductsListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [showInactive, setShowInactive] = useState(false);

  // Filter products
  const filteredProducts = state.products.filter(p => {
    // 1. Inactive check
    if (!p.isActive && !showInactive) return false;

    // 2. Category check
    if (selectedGroupId !== 'all' && p.categoryId !== selectedGroupId) return false;

    // 3. Search check
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      const matchName = p.name.toLowerCase().includes(term);
      const matchSerial = p.serial.toLowerCase().includes(term);
      const matchDesc = p.description?.toLowerCase().includes(term) || false;
      return matchName || matchSerial || matchDesc;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header and Filter area */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between pb-4 border-b border-stone-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">لیست و موجودی آنی کالاها (انبارگردانی لحظه‌ای)</h2>
          <p className="text-xs text-stone-500 mt-1">امکان مشاهده موجودی کل کالاها به همراه فیلترهای دسته بندی، هشدار نقطه سفارش و استعلام غیرفعال‌ها.</p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Group dropdown */}
          <div className="flex items-center gap-1.5 bg-white border border-stone-200 px-3 py-1.5 rounded-xl text-xs">
            <Filter className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-stone-500 font-semibold">دسته بندی:</span>
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="bg-transparent focus:outline-none pr-1 text-stone-900 font-medium font-sans cursor-pointer"
            >
              <option value="all">همه گروه‌های کالا</option>
              {state.productGroups.map(pg => (
                <option key={pg.id} value={pg.id}>{pg.name}</option>
              ))}
            </select>
          </div>

          {/* Toggle Inactives */}
          <label className="flex items-center gap-2 bg-white border border-stone-200 px-3.5 py-1.5 rounded-xl text-xs cursor-pointer select-none text-stone-700 hover:bg-stone-50 transition-colors">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="accent-rose-900 cursor-pointer w-3.5 h-3.5 rounded"
            />
            <span className="font-semibold">نمایش کالاهای غیرفعال</span>
            {showInactive ? <Eye className="w-4 h-4 text-rose-900" /> : <EyeOff className="w-4 h-4 text-stone-400" />}
          </label>
        </div>
      </div>

      {/* Search Input and Summary pills */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* Search bar */}
        <div className="md:col-span-2 relative">
          <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 pointer-events-none">
            <Search className="w-4.5 h-4.5" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="جستجو بر اساس نام کالا، بارکد، سریال یا توصیفات..."
            className="w-full pr-10 pl-4 py-2 bg-white border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-xl text-xs text-right transition-all"
          />
        </div>

        {/* Mini stats */}
        <div className="bg-rose-50/50 border border-rose-100/40 p-2.5 rounded-xl flex items-center justify-between text-xs">
          <span className="text-stone-600 font-semibold">تعداد کالاهای فیلتر شده:</span>
          <span className="font-mono font-black text-rose-900 bg-white/60 px-2 py-0.5 rounded border border-rose-100">{formatNumberPersian(filteredProducts.length)} کالا</span>
        </div>

        <div className="bg-amber-50/40 border border-amber-100/40 p-2.5 rounded-xl flex items-center justify-between text-xs">
          <span className="text-stone-600 font-semibold">کالاهای زیر نقطه سفارش (هشدار قرمز):</span>
          <span className="font-mono font-black text-amber-800 bg-white/60 px-2 py-0.5 rounded border border-amber-100">
            {formatNumberPersian(
              state.products.filter(p => p.isActive && getProductStock(p, state) < p.minStock).length
            )} کالا
          </span>
        </div>
      </div>

      {/* Main Grid View / Table */}
      <div className="bg-white border border-stone-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-250 text-stone-600 text-[11px] font-bold">
                <th className="p-3.5 text-center">ردیف</th>
                <th className="p-3.5">کد / سریال کالا</th>
                <th className="p-3.5">نام و شرح کالا</th>
                <th className="p-3.5">دسته بندی پایه</th>
                <th className="p-3.5">موجودی اولیه کالا</th>
                <th className="p-3.5">موجودی واقعی لحظه‌ای</th>
                <th className="p-3.5">واحد سنجش</th>
                <th className="p-3.5">حداقل ایمن سفارش</th>
                <th className="p-3.5">موجودی تفکیکی</th>
                <th className="p-3.5 text-center">وضعیت کالا</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-stone-400 font-semibold">هیچ کالایی با مشخصات وارد شده یافت نشد.</td>
                </tr>
              ) : (
                filteredProducts.map((p, index) => {
                  const currentStock = getProductStock(p, state);
                  const isUnderMin = currentStock < p.minStock;
                  
                  const group = state.productGroups.find(g => g.id === p.categoryId);
                  const subGroup = state.productSubgroups.find(s => s.id === p.subcategoryId);
                  const unit = state.productUnits.find(u => u.id === p.unitId);

                  // Decide row styles
                  let rowBgClass = 'hover:bg-stone-50/50';
                  let stockTextClass = 'text-stone-900 font-bold';

                  if (!p.isActive) {
                    rowBgClass = 'bg-stone-100/60 text-stone-400 hover:bg-stone-100/80 line-through';
                    stockTextClass = 'text-stone-400';
                  } else if (isUnderMin) {
                    rowBgClass = 'bg-rose-50/40 hover:bg-rose-50/70 border-r-4 border-r-rose-800';
                    stockTextClass = 'text-rose-900 font-black animate-pulse-once';
                  }

                  return (
                    <tr key={p.id} className={`transition-colors duration-150 ${rowBgClass}`}>
                      <td className="p-3.5 text-center font-mono text-stone-500">
                        {toPersianDigits(index + 1)}
                      </td>
                      <td className="p-3.5 font-mono text-stone-900 font-bold select-all">
                        {toPersianDigits(p.serial)}
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-stone-950">{p.name}</div>
                        {p.description && (
                          <div className="text-[10px] text-stone-400/90 mt-0.5 leading-relaxed font-sans max-w-sm truncate">
                            {p.description}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="text-stone-700 font-semibold">{group?.name || '—'}</div>
                        <div className="text-[10px] text-stone-400 mt-0.5">{subGroup?.name || '—'}</div>
                      </td>
                      <td className="p-3.5 font-mono text-stone-500 text-center">
                        {formatNumberPersian(p.initialStock)}
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="inline-flex gap-1.5 items-center">
                          <span className={`font-mono text-base ${stockTextClass}`}>
                            {formatNumberPersian(parseFloat(currentStock.toFixed(2)))}
                          </span>
                          <span className="text-[10px] text-stone-500">({unit?.name})</span>
                        </div>
                        {p.isActive && isUnderMin && (
                          <div className="flex items-center justify-center gap-1 text-[9px] text-rose-900 font-bold mt-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>کسری (زیر نقطه سفارش!)</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-stone-600">
                        {unit?.name}
                      </td>
                      <td className="p-3.5 font-mono text-stone-500 text-center">
                        {formatNumberPersian(p.minStock)}
                      </td>
                      <td className="p-3.5 text-stone-600 font-medium">
                        {formatProductQty(currentStock, unit)}
                      </td>
                      <td className="p-3.5 text-center">
                        {p.isActive ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-full px-2.5 py-0.5 text-[9px] font-bold">
                            <CheckCircle className="w-2.5 h-2.5" />
                            <span>فعال</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-stone-200 text-stone-600 rounded-full px-2.5 py-0.5 text-[9px] font-bold">
                            <span>غیرفعال</span>
                          </span>
                        )}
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
  );
}
