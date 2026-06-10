/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AppState, Product } from '../types';
import { 
  FileSpreadsheet, FileText, Printer, Calendar, ChartLine, ArrowDownLeft, ArrowUpRight, Search, ListFilter, Info
} from 'lucide-react';
import { toJalali, todayJalali, formatNumberPersian, toPersianDigits } from '../utils/jalali';
import { getProductStock, formatProductQty } from '../utils/storage';

interface ReportsPanelProps {
  state: AppState;
}

type TabType = 'incoming' | 'outgoing' | 'ledger';

export default function ReportsPanel({ state }: ReportsPanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('incoming');

  // Filters
  const [fromDate, setFromDate] = useState('1405/01/01');
  const [toDate, setToDate] = useState('1405/12/30');
  const [isFiltered, setIsFiltered] = useState(true);

  // Ledger Filter states
  const [selectedProductId, setSelectedProductId] = useState('');

  // Related Helpers
  const getPersonName = (id: string) => state.persons.find(p => p.id === id)?.name || 'نامشخص';
  const getWarehouseName = (id: string) => state.warehouses.find(w => w.id === id)?.name || 'نامشخص';

  const handleApplyFilter = () => {
    setIsFiltered(true);
  };

  // 1. INCOMING REPORT DATA CALCULATOR
  const getIncomingReport = () => {
    const list = state.goodsReceipts;
    return list.filter(doc => {
      const jalDate = toJalali(doc.date);
      return jalDate >= fromDate && jalDate <= toDate;
    });
  };

  // 2. OUTGOING REPORT DATA CALCULATOR
  const getOutgoingReport = () => {
    const list = state.goodsIssues;
    return list.filter(doc => {
      const jalDate = toJalali(doc.date);
      return jalDate >= fromDate && jalDate <= toDate;
    });
  };

  // 3. LEDGER CARDEX CALCULATOR CHRONOLOGICALLY
  const getProductLedger = () => {
    if (!selectedProductId) return [];
    const prod = state.products.find(p => p.id === selectedProductId);
    if (!prod) return [];

    const pUnit = state.productUnits.find(u => u.id === prod.unitId);
    const ratio = pUnit?.ratio || 1;

    // Events structure we want:
    // { date, docNo, typeStr, personName, warehouseName, qtyInPrimary, qtyOutPrimary, runningBalance }
    const events: any[] = [];

    // Row A: Initial Stock
    events.push({
      date: '1405/01/01', // Standard start
      docNo: 'سند افتتاحیه کالا',
      typeStr: 'موجودی اولیه اول دوره',
      personName: 'تعریف اولیه کالا',
      warehouseName: 'انبار اختصاصی کالا',
      qtyInPrimary: prod.initialStock,
      qtyOutPrimary: 0,
      timestamp: 0 // Earliest
    });

    // Row B: Goods receipts (Incoming manual)
    state.goodsReceipts.forEach(gr => {
      gr.items.forEach(it => {
        if (it.productId === selectedProductId) {
          const qtyInPr = it.unitType === 'primary' ? it.qty : (it.qty / ratio);
          events.push({
            date: toJalali(gr.date),
            docNo: gr.invoiceNo,
            typeStr: `رسید ورود کالا (فاکتور)`,
            personName: getPersonName(gr.personId),
            warehouseName: getWarehouseName(gr.warehouseId),
            qtyInPrimary: qtyInPr,
            qtyOutPrimary: 0,
            timestamp: new Date(gr.date).getTime()
          });
        }
      });
    });

    // Row C: Goods issues (Outgoing manual)
    state.goodsIssues.forEach(gi => {
      gi.items.forEach(it => {
        if (it.productId === selectedProductId) {
          const qtyOutPr = it.unitType === 'primary' ? it.qty : (it.qty / ratio);
          events.push({
            date: toJalali(gi.date),
            docNo: gi.invoiceNo,
            typeStr: `حواله خروج کالا (فاکتور)`,
            personName: getPersonName(gi.personId),
            warehouseName: getWarehouseName(gi.warehouseId),
            qtyInPrimary: 0,
            qtyOutPrimary: qtyOutPr,
            timestamp: new Date(gi.date).getTime()
          });
        }
      });
    });

    // Row D: Production Target (Produced and added)
    state.productionLogs.forEach(pl => {
      const formula = state.formulas.find(f => f.id === pl.formulaId);
      if (formula && formula.targetProductId === selectedProductId) {
        // Produced product
        const pRatio = pUnit?.ratio || 1;
        const qtyInPr = pl.unitType === 'primary' ? pl.qty : (pl.qty / pRatio);
        events.push({
          date: toJalali(pl.date),
          docNo: `تولید-${pl.id.slice(-5)}`,
          typeStr: `تولید نهایی (سند مخزن)`,
          personName: 'بخش تولید و پخت کارگاه',
          warehouseName: getWarehouseName('w-2'), // Product Warehouse
          qtyInPrimary: qtyInPr,
          qtyOutPrimary: 0,
          timestamp: new Date(pl.date).getTime()
        });
      }
    });

    // Row E: Production Ingredients (Consumed and deducted)
    state.productionLogs.forEach(pl => {
      pl.ingredientsUsed.forEach(ing => {
        if (ing.productId === selectedProductId) {
          const qtyOutPr = ing.unitType === 'primary' ? ing.qty : (ing.qty / ratio);
          events.push({
            date: toJalali(pl.date),
            docNo: `تولید-${pl.id.slice(-5)}`,
            typeStr: `مصرف در تولید (مواد مصرفی)`,
            personName: 'بخش تولید و پخت کارگاه',
            warehouseName: getWarehouseName('w-1'), // Materials Warehouse
            qtyInPrimary: 0,
            qtyOutPrimary: qtyOutPr,
            timestamp: new Date(pl.date).getTime()
          });
        }
      });
    });

    // Sort events:
    // Initial Stock (timestamp: 0) goes first, then sorted by timestamp chronologically
    events.sort((a, b) => {
      if (a.timestamp === 0) return -1;
      if (b.timestamp === 0) return 1;
      return a.timestamp - b.timestamp;
    });

    // Calculate running balance
    let currentBal = 0;
    const ledgerWithBalance = events.map(ev => {
      currentBal += ev.qtyInPrimary - ev.qtyOutPrimary;
      return {
        ...ev,
        runningBalance: currentBal
      };
    });

    // Filter by jalali date boundaries
    return ledgerWithBalance.filter(ev => ev.date >= fromDate && ev.date <= toDate || ev.timestamp === 0);
  };

  // EXCEL / CSV EXPORTER LAYER WIHT RTL UTF-8 BOM
  const handleExportCSV = () => {
    let csvContent = '\uFEFF'; // Add BOM for Excel UTF-8 native support!
    let fileName = '';

    if (activeTab === 'incoming') {
      fileName = `گزارش_ورود_کالا_${fromDate.replace(/\//g,'-')}_تا_${toDate.replace(/\//g,'-')}.csv`;
      csvContent += 'ردیف,شماره فاکتور,تاریخ سند,انبار مقصد,تحویل دهنده,شرح کالا,مقدار,فی واحد (ریال),مبلغ کل فاکتور\n';
      
      const rows = getIncomingReport();
      rows.forEach((doc, i) => {
        doc.items.forEach(it => {
          const prName = state.products.find(p => p.id === it.productId)?.name || '';
          csvContent += `"${i+1}","${doc.invoiceNo}","${toJalali(doc.date)}","${getWarehouseName(doc.warehouseId)}","${getPersonName(doc.personId)}","${prName}","${it.qty}","${it.price}","${it.qty * it.price}"\n`;
        });
      });
    } else if (activeTab === 'outgoing') {
      fileName = `گزارش_خروج_کالا_${fromDate.replace(/\//g,'-')}_تا_${toDate.replace(/\//g,'-')}.csv`;
      csvContent += 'ردیف,شماره فاکتور,تاریخ حواله,انبار مبدا,مشتری / تحویل گیرنده,شرح کالا,مقدار,فی واحد (ریال),مبلغ کل حواله\n';
      
      const rows = getOutgoingReport();
      rows.forEach((doc, i) => {
        doc.items.forEach(it => {
          const prName = state.products.find(p => p.id === it.productId)?.name || '';
          csvContent += `"${i+1}","${doc.invoiceNo}","${toJalali(doc.date)}","${getWarehouseName(doc.warehouseId)}","${getPersonName(doc.personId)}","${prName}","${it.qty}","${it.price}","${it.qty * it.price}"\n`;
        });
      });
    } else {
      const prod = state.products.find(p => p.id === selectedProductId);
      fileName = `گش‌دست‌گردش_کالا_${prod?.name || 'کالا'}.csv`;
      csvContent += 'ردیف,تاریخ تراکنش,شماره سند,نوع رویداد نوسانات,طرف حساب,انبار ذیربط,وارده (مثبت),صادره (منفی),موجودی جاری نهایی\n';
      
      const rows = getProductLedger();
      rows.forEach((ev, i) => {
        csvContent += `"${i+1}","${ev.date}","${ev.docNo}","${ev.typeStr}","${ev.personName}","${ev.warehouseName}","${ev.qtyInPrimary}","${ev.qtyOutPrimary}","${ev.runningBalance}"\n`;
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // NATIVE SYSTEM PRINT TRIGGER
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Reports Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-stone-200 gap-4 no-print">
        <div>
          <h2 className="text-xl font-bold text-stone-900">سامانه جامع گزارشات انبارداری آریا</h2>
          <p className="text-xs text-stone-500 mt-1">تولید اسناد مکتوب، گزارش گردش فیزیکی کالاها (کارکس) و خروجی‌های معتبر اکسل و پی دی اف.</p>
        </div>

        {/* Top filter select */}
        <div className="flex bg-stone-100 p-0.5 rounded-xl border border-stone-200 text-xs">
          <button
            onClick={() => setActiveTab('incoming')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
              activeTab === 'incoming' ? 'bg-white text-rose-900 shadow-sm font-bold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>گزارشات ورود</span>
          </button>
          <button
            onClick={() => setActiveTab('outgoing')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
              activeTab === 'outgoing' ? 'bg-white text-rose-900 shadow-sm font-bold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>گزارشات خروج</span>
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
              activeTab === 'ledger' ? 'bg-white text-rose-900 shadow-sm font-bold' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ChartLine className="w-3.5 h-3.5" />
            <span>گزارش کامل گردش کالاها (منبع)</span>
          </button>
        </div>
      </div>

      {/* FILTER BUILDER CARDS SECTION */}
      <div className="bg-white border border-stone-200 p-4 rounded-xl shadow-sm space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Range picker shamsi */}
            <div className="flex items-center gap-1.5 bg-stone-100 border border-stone-200 px-3 py-1 text-xs rounded-xl">
              <Calendar className="w-3.5 h-3.5 text-stone-500" />
              <span className="text-stone-600 font-semibold">از تاریخ:</span>
              <input
                type="text"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-20 text-center font-mono font-bold text-stone-900 focus:outline-none"
                placeholder="1405/01/01"
              />
              <span className="text-stone-300">|</span>
              <span className="text-stone-600 font-semibold">تا:</span>
              <input
                type="text"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-20 text-center font-mono font-bold text-stone-900 focus:outline-none"
                placeholder="1405/12/30"
              />
            </div>

            {/* Product Cardex picker */}
            {activeTab === 'ledger' && (
              <div className="flex items-center gap-1.5 bg-stone-100 border border-stone-200 px-3 py-1 rounded-xl text-xs">
                <Search className="w-4 h-4 text-stone-400" />
                <span className="text-stone-600 font-semibold">کالا:</span>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="bg-transparent focus:outline-none text-stone-900 font-bold"
                >
                  <option value="">انتخاب کالای مربوطه...</option>
                  {state.products.map(pr => (
                    <option key={pr.id} value={pr.id}>{pr.name} ({pr.serial})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleApplyFilter}
              className="px-5 py-1.5 bg-stone-800 hover:bg-stone-950 text-white font-bold text-xs rounded-xl cursor-pointer shadow-sm transition-all"
            >
              به‌روزرسانی فیلترها
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-250/50 font-bold text-xs rounded-xl cursor-pointer transition-all"
              title="خروجی مستقیم اکسل CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>دانلود فایل Excel</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-rose-900 hover:bg-rose-950 text-white font-bold text-xs rounded-xl cursor-pointer transition-all"
              title="پرینت و دانلود نسخه PDF کامل"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>پرینت / دانلود PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* REPORT VIEWS DESIGN CONTENT */}

      {/* A. GOODS RECEIPTS */}
      {activeTab === 'incoming' && isFiltered && (
        <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden print-shadow-none">
          <div className="p-4 bg-stone-50 border-b border-stone-200 print-only hidden flex justify-between items-center pr-6 mb-4">
            <div>
              <h2 className="text-base font-bold text-rose-900">گزارش تراز و ورودی کالا به انبارها</h2>
              <span className="text-[10px] text-stone-500">محدوده گزارش: از تاریخ {fromDate} تا {toDate}</span>
            </div>
            <div className="text-xs text-stone-400">سیستم انبارداری آریا</div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-stone-55 border-b border-stone-250 text-stone-600 text-[11px] font-bold">
                  <th className="p-3 text-center">ردیف</th>
                  <th className="p-3">شماره فاکتور خرید</th>
                  <th className="p-3">تاریخ ثبت</th>
                  <th className="p-3">انبار کالا</th>
                  <th className="p-3">شخص تحویل دهنده (وارد کننده)</th>
                  <th className="p-3">کالاها وارده</th>
                  <th className="p-3 text-center">مقدار</th>
                  <th className="p-3 text-center">بهای واحد (ریال)</th>
                  <th className="p-3 text-center">قیمت کل (ریال)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {getIncomingReport().length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-stone-400 font-semibold">هیچ داده ورودی کالا یافت نشد.</td>
                  </tr>
                ) : (
                  getIncomingReport().map((doc, docIdx) => {
                    const warehouse = getWarehouseName(doc.warehouseId);
                    const person = getPersonName(doc.personId);

                    return doc.items.map((it, itIdx) => {
                      const pr = state.products.find(p => p.id === it.productId);
                      const un = state.productUnits.find(u => u.id === pr?.unitId);
                      const unTitle = it.unitType === 'primary' ? un?.name : (un?.secondaryName || un?.name);

                      return (
                        <tr key={`${doc.id}-${it.productId}`} className="hover:bg-stone-50/50">
                          {itIdx === 0 ? (
                            <>
                              <td className="p-3 text-center font-mono text-stone-400 align-middle" rowSpan={doc.items.length}>
                                {toPersianDigits(docIdx + 1)}
                              </td>
                              <td className="p-3 font-mono font-bold text-stone-900 align-middle" rowSpan={doc.items.length}>
                                {toPersianDigits(doc.invoiceNo)}
                              </td>
                              <td className="p-3 font-mono align-middle" rowSpan={doc.items.length}>
                                {toJalali(doc.date)}
                              </td>
                              <td className="p-3 text-stone-600 align-middle" rowSpan={doc.items.length}>
                                {warehouse}
                              </td>
                              <td className="p-3 font-semibold text-stone-900 align-middle" rowSpan={doc.items.length}>
                                توسط {person}
                              </td>
                            </>
                          ) : null}
                          <td className="p-3 font-bold text-rose-950">{pr?.name} ({toPersianDigits(pr?.serial || '')})</td>
                          <td className="p-3 font-mono text-center font-bold text-stone-850">{formatNumberPersian(it.qty)} {unTitle}</td>
                          <td className="p-3 font-mono text-center text-stone-500">{formatNumberPersian(it.price)}</td>
                          <td className="p-3 font-mono text-center font-black text-emerald-800">{formatNumberPersian(it.qty * it.price)}</td>
                        </tr>
                      );
                    });
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* B. GOODS ISSUES */}
      {activeTab === 'outgoing' && isFiltered && (
        <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden print-shadow-none">
          <div className="p-4 bg-stone-50 border-b border-stone-200 print-only hidden flex justify-between items-center pr-6 mb-4">
            <div>
              <h2 className="text-base font-bold text-rose-900">گزارش نوسانات و خروجی کالا از انبارها</h2>
              <span className="text-[10px] text-stone-500">محدوده گزارش: از تاریخ {fromDate} تا {toDate}</span>
            </div>
            <div className="text-xs text-stone-400">سیستم انبارداری آریا</div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-stone-55 border-b border-stone-250 text-stone-600 text-[11px] font-bold">
                  <th className="p-3 text-center">ردیف</th>
                  <th className="p-3">شماره حواله خروج</th>
                  <th className="p-3">تاریخ حواله</th>
                  <th className="p-3">انبار مبدا کالا</th>
                  <th className="p-3">مشتری / تحویل گیرنده نهایی</th>
                  <th className="p-3">اقلام صادره</th>
                  <th className="p-3 text-center">مقدار صادره</th>
                  <th className="p-3 text-center">بهای واحد (ریال)</th>
                  <th className="p-3 text-center">مبلغ کل حواله</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {getOutgoingReport().length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-stone-400 font-semibold">هیچ داده خروجی کالا یافت نشد.</td>
                  </tr>
                ) : (
                  getOutgoingReport().map((doc, docIdx) => {
                    const warehouse = getWarehouseName(doc.warehouseId);
                    const person = getPersonName(doc.personId);

                    return doc.items.map((it, itIdx) => {
                      const pr = state.products.find(p => p.id === it.productId);
                      const un = state.productUnits.find(u => u.id === pr?.unitId);
                      const unTitle = it.unitType === 'primary' ? un?.name : (un?.secondaryName || un?.name);

                      return (
                        <tr key={`${doc.id}-${it.productId}`} className="hover:bg-stone-50/50">
                          {itIdx === 0 ? (
                            <>
                              <td className="p-3 text-center font-mono text-stone-400 align-middle" rowSpan={doc.items.length}>
                                {toPersianDigits(docIdx + 1)}
                              </td>
                              <td className="p-3 font-mono font-bold text-stone-900 align-middle" rowSpan={doc.items.length}>
                                {toPersianDigits(doc.invoiceNo)}
                              </td>
                              <td className="p-3 font-mono align-middle" rowSpan={doc.items.length}>
                                {toJalali(doc.date)}
                              </td>
                              <td className="p-3 text-stone-600 align-middle" rowSpan={doc.items.length}>
                                {warehouse}
                              </td>
                              <td className="p-3 font-semibold text-stone-900 align-middle" rowSpan={doc.items.length}>
                                {person}
                              </td>
                            </>
                          ) : null}
                          <td className="p-3 font-bold text-rose-950">{pr?.name} ({toPersianDigits(pr?.serial || '')})</td>
                          <td className="p-3 font-mono text-center font-bold text-stone-850">{formatNumberPersian(it.qty)} {unTitle}</td>
                          <td className="p-3 font-mono text-center text-stone-500">{formatNumberPersian(it.price)}</td>
                          <td className="p-3 font-mono text-center font-black text-rose-900">{formatNumberPersian(it.qty * it.price)}</td>
                        </tr>
                      );
                    });
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* C. PRODUCT CARDEX LEDGER CHRONOLOGICALLY */}
      {activeTab === 'ledger' && (
        <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden print-shadow-none">
          <div className="p-4 bg-stone-50 border-b border-stone-210 flex justify-between items-center mb-4">
            <div>
              <h2 className="text-sm font-bold text-rose-900">گزارش فلو و گردش کارتکس کالا (منبع نشت موجودی)</h2>
              <span className="text-[10px] text-stone-500 block. mt-1 leading-relaxed">
                {selectedProductId 
                  ? `کارت آمار تفکیکی کالا: «${state.products.find(p => p.id === selectedProductId)?.name}» در بازه {${fromDate} تا ${toDate}}` 
                  : 'یک کالا را برای تحلیل انتخاب کنید'
                }
              </span>
            </div>
            <div className="text-xs text-stone-400">سیستم انبارداری آریا</div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-250 text-stone-600 text-[11px] font-bold">
                  <th className="p-3 text-center">ردیف</th>
                  <th className="p-3">تاریخ ثبت سند</th>
                  <th className="p-3">شماره سند سند</th>
                  <th className="p-3">نوع رویداد (واریز/برداشت/تولید)</th>
                  <th className="p-3">تحویل دهنده / گیرنده ذیربط</th>
                  <th className="p-3 text-center bg-emerald-50/40 text-emerald-900 font-extrabold">وارده (+)</th>
                  <th className="p-3 text-center bg-rose-50/40 text-rose-900 font-extrabold">صادره (-)</th>
                  <th className="p-3 text-center bg-stone-100/60 text-stone-800 font-black">موجودی معادل جاری</th>
                  <th className="p-3">انبار مبدا/مقصد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800 font-sans">
                {!selectedProductId ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-stone-400 font-bold select-none">
                      جهت تهیه و تولید گزارش کامل کارتکس کالا، ابتدا کالا را از کادر فیلترهای بالا انتخاب فرمایید.
                    </td>
                  </tr>
                ) : getProductLedger().length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-12 text-center text-stone-400 font-semibold">هیچ رویدادی برای این کالا وجود ندارد.</td>
                  </tr>
                ) : (
                  getProductLedger().map((ev, idx) => {
                    const pr = state.products.find(p => p.id === selectedProductId);
                    const unit = state.productUnits.find(u => u.id === pr?.unitId);

                    return (
                      <tr key={idx} className="hover:bg-stone-50/50">
                        <td className="p-3 text-center font-mono text-stone-500">
                          {toPersianDigits(idx + 1)}
                        </td>
                        <td className="p-3 font-mono">
                          {ev.date}
                        </td>
                        <td className="p-3 font-mono font-bold text-stone-900">
                          {toPersianDigits(ev.docNo)}
                        </td>
                        <td className="p-3 font-semibold">
                          {ev.typeStr}
                        </td>
                        <td className="p-3 font-medium text-stone-700">
                          {ev.personName}
                        </td>
                        <td className="p-3 font-mono text-center font-bold text-emerald-800 bg-emerald-50/20">
                          {ev.qtyInPrimary > 0 ? (
                            <span>{formatNumberPersian(parseFloat(ev.qtyInPrimary.toFixed(2)))} {unit?.name}</span>
                          ) : '—'}
                        </td>
                        <td className="p-3 font-mono text-center font-bold text-rose-900 bg-rose-50/20">
                          {ev.qtyOutPrimary > 0 ? (
                            <span>{formatNumberPersian(parseFloat(ev.qtyOutPrimary.toFixed(2)))} {unit?.name}</span>
                          ) : '—'}
                        </td>
                        <td className="p-3 font-mono text-center font-bold text-stone-900 bg-stone-100/40 text-sm">
                          {formatNumberPersian(parseFloat(ev.runningBalance.toFixed(2)))} {unit?.name}
                        </td>
                        <td className="p-3 text-stone-500">
                          {ev.warehouseName}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
