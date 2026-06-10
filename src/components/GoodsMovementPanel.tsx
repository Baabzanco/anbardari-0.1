/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from 'react';
import { AppState, GoodsReceipt, GoodsIssue, GoodsReceiptItem, GoodsIssueItem, Product } from '../types';
import { 
  ArrowDownLeft, ArrowUpRight, Plus, Eye, Trash2, Edit2, Check, X, Calendar, Printer, Download, ShoppingBag, PlusCircle, UserCheck, FileText, Info
} from 'lucide-react';
import { toJalali, todayJalali, formatNumberPersian, toPersianDigits, jalaliStringToGregorianStr } from '../utils/jalali';
import { convertToPrimaryQty } from '../utils/storage';

interface GoodsMovementPanelProps {
  state: AppState;
  onChange: (newState: AppState) => void;
  type: 'incoming' | 'outgoing'; // Incoming receipt or outgoing issue
}

export default function GoodsMovementPanel({ state, onChange, type }: GoodsMovementPanelProps) {
  // Tabs & filters
  const [fromDate, setFromDate] = useState('1405/01/01');
  const [toDate, setToDate] = useState('1405/12/30');
  const [isFiltered, setIsFiltered] = useState(true);

  // Modal display control
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewInvoice, setViewInvoice] = useState<any | null>(null);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);

  // New Invoice Form Values
  const [invoiceDate, setInvoiceDate] = useState(todayJalali());
  const [invoiceWarehouseId, setInvoiceWarehouseId] = useState('w-1');
  const [invoicePersonId, setInvoicePersonId] = useState('');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  
  // Current invoice items being built
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);

  // Item builder row temp values
  const [tempProductId, setTempProductId] = useState('');
  const [tempQty, setTempQty] = useState('');
  const [tempPrice, setTempPrice] = useState('');
  const [tempUnitType, setTempUnitType] = useState<'primary' | 'secondary'>('primary');

  // Helpers to fetch related entities
  const getPersonName = (id: string) => state.persons.find(p => p.id === id)?.name || 'نامشخص';
  const getWarehouseName = (id: string) => state.warehouses.find(w => w.id === id)?.name || 'نامشخص';
  
  // Convert Shamsi date ranges for filtering
  const showList = () => {
    setIsFiltered(true);
  };

  // filter incoming or outgoing logs
  const rawList = type === 'incoming' ? state.goodsReceipts : state.goodsIssues;
  
  const filteredList = rawList.filter(doc => {
    if (!isFiltered) return false;
    const docJalali = toJalali(doc.date);
    return docJalali >= fromDate && docJalali <= toDate;
  });

  // Calculate standard next auto-incrementing invoice number
  const generateNextInvoiceNo = () => {
    const list = type === 'incoming' ? state.goodsReceipts : state.goodsIssues;
    if (list.length === 0) return type === 'incoming' ? '10001' : '20001';
    const nos = list.map(x => parseInt(x.invoiceNo)).filter(n => !isNaN(n));
    if (nos.length === 0) return type === 'incoming' ? '10001' : '20001';
    return (Math.max(...nos) + 1).toString();
  };

  // Add Item to Current Invoice items list
  const handleAddNewItemToInvoice = () => {
    if (!tempProductId || !tempQty || parseFloat(tempQty) <= 0) return;
    
    // Check duplication inside current invoice items list
    if (invoiceItems.some(i => i.productId === tempProductId)) {
      alert('این کالا قبلاً به لیست فاکتور جاری افزوده شده است!');
      return;
    }

    const priceNum = parseFloat(tempPrice) || 0;
    const newItem = {
      productId: tempProductId,
      qty: parseFloat(tempQty),
      price: priceNum,
      unitType: tempUnitType
    };

    setInvoiceItems([...invoiceItems, newItem]);
    setTempProductId('');
    setTempQty('');
    setTempPrice('');
    setTempUnitType('primary');
  };

  const handleRemoveItemFromInvoice = (productId: string) => {
    setInvoiceItems(invoiceItems.filter(i => i.productId !== productId));
  };

  // Close modal and clean forms
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingInvoiceId(null);
    setInvoiceItems([]);
    setInvoicePersonId('');
    setInvoiceNotes('');
    setInvoiceDate(todayJalali());
  };

  // Save/Submit complete invoice document
  const handleSaveInvoice = (e: FormEvent) => {
    e.preventDefault();
    if (!invoicePersonId || !invoiceWarehouseId || invoiceItems.length === 0) {
      alert('لطفاً مشخصات فاکتور و حداقل یک کالای همراه‌دار را وارد کنید.');
      return;
    }

    const gDate = jalaliStringToGregorianStr(invoiceDate);

    if (editingInvoiceId) {
      // Editing Mode
      if (type === 'incoming') {
        const updated = state.goodsReceipts.map(gr => {
          if (gr.id === editingInvoiceId) {
            return {
              ...gr,
              date: gDate,
              personId: invoicePersonId,
              warehouseId: invoiceWarehouseId,
              notes: invoiceNotes,
              items: [...invoiceItems]
            };
          }
          return gr;
        });
        onChange({ ...state, goodsReceipts: updated });
      } else {
        const updated = state.goodsIssues.map(gi => {
          if (gi.id === editingInvoiceId) {
            return {
              ...gi,
              date: gDate,
              personId: invoicePersonId,
              warehouseId: invoiceWarehouseId,
              notes: invoiceNotes,
              items: [...invoiceItems]
            };
          }
          return gi;
        });
        onChange({ ...state, goodsIssues: updated });
      }
    } else {
      // Creation Mode
      const docId = `doc-${Date.now()}`;
      const docNo = generateNextInvoiceNo();
      
      const newInvoice = {
        id: docId,
        invoiceNo: docNo,
        date: gDate,
        personId: invoicePersonId,
        warehouseId: invoiceWarehouseId,
        notes: invoiceNotes.trim() || undefined,
        items: [...invoiceItems]
      };

      if (type === 'incoming') {
        onChange({
          ...state,
          goodsReceipts: [...state.goodsReceipts, newInvoice]
        });
      } else {
        onChange({
          ...state,
          goodsIssues: [...state.goodsIssues, newInvoice]
        });
      }
    }

    handleCloseModal();
  };

  // Trigger invoice edit
  const handleInitiateEdit = (doc: any) => {
    setEditingInvoiceId(doc.id);
    setInvoiceDate(toJalali(doc.date));
    setInvoiceWarehouseId(doc.warehouseId);
    setInvoicePersonId(doc.personId);
    setInvoiceNotes(doc.notes || '');
    setInvoiceItems([...doc.items]);
    setIsModalOpen(true);
  };

  // Trigger document deletion
  const handleDeleteInvoice = (docId: string) => {
    if (confirm('آیا مطمئن هستید که می‌خواهید این فاکتور را حذف کنید؟ با این کار موجودی کالاها اصلاح می‌شود.')) {
      if (type === 'incoming') {
        onChange({
          ...state,
          goodsReceipts: state.goodsReceipts.filter(g => g.id !== docId)
        });
      } else {
        onChange({
          ...state,
          goodsIssues: state.goodsIssues.filter(g => g.id !== docId)
        });
      }
    }
  };

  // Print Invoice document handler
  const handlePrintWindow = (invoice: any) => {
    const isIncoming = type === 'incoming';
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const personLabel = isIncoming ? 'واردکننده کالا' : 'تحویل‌گیرنده / خریدار';
    const title = isIncoming ? 'فاکتور الکترونیک ورود به انبار کالا' : 'فاکتور الکترونیک خروج کالا از انبار';

    const itemsHTML = invoice.items.map((item: any, i: number) => {
      const prod = state.products.find(p => p.id === item.productId);
      const unit = state.productUnits.find(u => u.id === prod?.unitId);
      const uName = item.unitType === 'primary' ? unit?.name : (unit?.secondaryName || unit?.name);
      return `
        <tr style="border-bottom: 1px solid #ddd; text-align: right;">
          <td style="padding: 10px; font-family: monospace;">${i+1}</td>
          <td style="padding: 10px; font-weight: bold;">${prod?.serial || ''}</td>
          <td style="padding: 10px;">${prod?.name || ''}</td>
          <td style="padding: 10px; font-family: monospace;">${item.qty} ${uName}</td>
          <td style="padding: 10px; font-family: monospace;">${parseFloat(item.price).toLocaleString()} ریال</td>
          <td style="padding: 10px; font-family: monospace; font-weight: bold;">${(item.qty * item.price).toLocaleString()} ریال</td>
        </tr>
      `;
    }).join('');

    const totalSum = invoice.items.reduce((acc: number, it: any) => acc + (it.qty * it.price), 0);

    printWindow.document.write(`
      <html dir="rtl" lang="fa">
      <head>
        <title>${title} - ${invoice.invoiceNo}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700;900&display=swap');
          body { font-family: 'Vazirmatn', sans-serif; padding: 40px; background-color: #fff; color: #333; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #800020; padding-bottom: 15px; margin-bottom: 30px; }
          .title { font-size: 22px; font-weight: 900; color: #800020; }
          .meta-info { display: grid; grid-cols-2; font-size: 13px; line-height: 2; margin-bottom: 30px; background: #fafafa; padding: 15px; border-radius: 8px; border: 1px solid #eee; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
          th { background-color: #800020; color: white; padding: 10px; font-size: 13px; font-weight: bold; }
          td { font-size: 13px; font-family: 'Vazirmatn', sans-serif; }
          .footer { margin-top: 50px; font-size: 11px; text-align: center; border-top: 1px dashed #ddd; padding-top: 15px; color: #777; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">${title} </div>
            <div style="font-size: 12px; color: #666; margin-top: 5px;">سیستم یکپارچه انبارداری و فرمولاسیون آریا</div>
          </div>
          <div style="text-align: left;">
            <div>شماره سند: <strong style="color:#800020;">${invoice.invoiceNo}</strong></div>
            <div>تاریخ ثبت سند: <strong>${toJalali(invoice.date)}</strong></div>
          </div>
        </div>
        <div class="meta-info" style="display: flex; justify-content: space-between;">
          <div>
            <div><strong>انبار مقصد/مبدا:</strong> ${getWarehouseName(invoice.warehouseId)}</div>
            <div><strong>${personLabel}:</strong> ${getPersonName(invoice.personId)}</div>
          </div>
          <div>
            <div><strong>توضیحات فاکتور:</strong> ${invoice.notes || 'بدون توضیحات ویژه'}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 80px;">ردیف</th>
              <th style="width: 150px;">کد کالا</th>
              <th>عنوان کالا</th>
              <th style="width: 180px;">مقدار وارده / خارجه</th>
              <th>قیمت واحد</th>
              <th>قیمت کل فاکتور</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHTML}
            <tr style="background:#f9f9f9; font-weight:bold; border-top: 2px solid #800020;">
              <td colspan="4" style="padding:15px; text-align:left;">جمع کل فاکتور:</td>
              <td colspan="2" style="padding:15px; font-family: monospace; font-size:15px; color:#800020;">${totalSum.toLocaleString()} ریال</td>
            </tr>
          </tbody>
        </table>
        <div style="display: flex; justify-content: space-around; margin-top: 80px; font-size: 13px;">
          <div>مهر و امضای تحویل‌دهنده</div>
          <div>مهر و امضای انباردار</div>
          <div>مهر و امضای تحویل‌گیرنده</div>
        </div>
        <div class="footer">
          قدرت گرفته از سامانه ثبت فاکتور آریا (آفلاین) - نسخه مدرن و تحت وب هماهنگ دسکتاپ
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Tab Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-stone-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">
            {type === 'incoming' ? 'ورود کالا به انبار (فاکتور خرید / واریز)' : 'خروج کالا از انبار (فاکتور فروش / حواله)'}
          </h2>
          <p className="text-xs text-stone-500 mt-1 font-sans">
            {type === 'incoming' 
              ? 'ثبت کالاها تحث مسئولیت تحویل‌دهندگان مشخص و صدور شناسه فاکتور سیستمی.' 
              : 'ثبت خروجی مجاز بسته‌بندی‌ها یا مواد خام اولیه، با کسر تضمینی از کارهای انبار.'}
          </p>
        </div>

        {/* Date Filters and "+ NEW" Invoice button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-stone-200 px-3 py-1 text-xs rounded-xl">
            <Calendar className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-stone-500 font-semibold">از تاریخ:</span>
            <input
              type="text"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-20 focus:outline-none text-center font-mono font-bold text-stone-900 bg-transparent"
              placeholder="1405/01/01"
            />
            <span className="text-stone-300">|</span>
            <span className="text-stone-500 font-semibold">تا:</span>
            <input
              type="text"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-20 focus:outline-none text-center font-mono font-bold text-stone-900 bg-transparent"
              placeholder="1405/12/30"
            />
          </div>

          <button
            onClick={showList}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-900 text-white font-bold text-xs rounded-xl cursor-pointer transition-all shadow-sm"
          >
            تهیه گزارش
          </button>

          <button
            onClick={() => {
              setEditingInvoiceId(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-950 text-white font-bold text-xs rounded-xl cursor-pointer transition-all shadow-md shadow-rose-900/10"
          >
            <Plus className="w-4 h-4" />
            <span>جدید</span>
          </button>
        </div>
      </div>

      {/* Invoice Grid Table */}
      <div className="bg-white border border-stone-200/85 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-250 text-stone-600 text-[11px] font-bold">
                <th className="p-3.5 text-center">ردیف</th>
                <th className="p-3.5">شماره فاکتور سند</th>
                <th className="p-3.5">تاریخ ثبت</th>
                <th className="p-3.5">انبار مقصد/مبدا</th>
                <th className="p-3.5">
                  {type === 'incoming' ? 'شخص تحویل دهنده (وارد کننده)' : 'شخص تحویل گیرنده (خریدار)'}
                </th>
                <th className="p-3.5">تعداد ردیف کالاها</th>
                <th className="p-3.5">توضیحات سند</th>
                <th className="p-3.5 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
              {!isFiltered ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-stone-400 font-semibold">
                    جهت نمایش لیست فاکتورها، ابتدا تاریخ‌های فیلتر را تنظیم نموده و سپس روی دکمه «تهیه گزارش» کلیک کنید.
                  </td>
                </tr>
              ) : filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-stone-400 font-semibold">
                    در محدوده تاریخی انتخاب شده هیچ فاکتور سندی یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredList.map((doc, i) => (
                  <tr key={doc.id} className="hover:bg-stone-50/50">
                    <td className="p-3.5 text-center font-mono text-stone-500">
                      {toPersianDigits(i + 1)}
                    </td>
                    <td className="p-3.5 font-mono text-stone-900 font-bold">
                      {toPersianDigits(doc.invoiceNo)}
                    </td>
                    <td className="p-3.5 font-mono font-medium">
                      {toJalali(doc.date)}
                    </td>
                    <td className="p-3.5 text-stone-600">
                      {getWarehouseName(doc.warehouseId)}
                    </td>
                    <td className="p-3.5 font-semibold text-stone-900">
                      {type === 'incoming' ? (
                        <div className="flex flex-col gap-0.5">
                          <span>توسط {getPersonName(doc.personId)}</span>
                          <span className="text-[9px] text-emerald-800 bg-emerald-50 self-start px-1 py-0.2 rounded border border-emerald-100/50">وارد انبار شده</span>
                        </div>
                      ) : (
                        <span>{getPersonName(doc.personId)}</span>
                      )}
                    </td>
                    <td className="p-3.5 font-mono text-center font-bold text-rose-900">
                      {toPersianDigits(doc.items.length)} ردیف
                    </td>
                    <td className="p-3.5 text-stone-500 max-w-xs truncate">
                      {doc.notes || '—'}
                    </td>
                    <td className="p-3.5 text-left">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewInvoice({ ...doc, isIncoming: type === 'incoming' })}
                          className="bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-250/50 p-1.5 rounded-lg transition-all cursor-pointer"
                          title="مشاهده فاکتور"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleInitiateEdit(doc)}
                          className="bg-stone-50 hover:bg-rose-50 text-stone-600 hover:text-rose-900 border border-stone-250/50 p-1.5 rounded-lg transition-all cursor-pointer"
                          title="ویرایش حواله"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handlePrintWindow(doc)}
                          className="bg-rose-900 hover:bg-rose-950 text-white p-1.5 rounded-lg transition-all cursor-pointer"
                          title="چاپ مستقیم فاکتور"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteInvoice(doc.id)}
                          className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg transition-all cursor-pointer"
                          title="حذف سند"
                        >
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

      {/* POPUP MODAL: Add/Edit Invoice */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col p-6 shadow-2xl relative">
            
            {/* Modal Exit */}
            <button 
              onClick={handleCloseModal}
              className="absolute top-4 left-4 p-2 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-3 mb-4">
              {editingInvoiceId 
                ? `ویرایش فاکتور انبار به شماره ${toPersianDigits(generateNextInvoiceNo())}`
                : `ثبت فاکتور سند جدید (${type === 'incoming' ? 'ورودی کالاها' : 'کارت حواله خروجی'})`
              }
            </h3>

            <form onSubmit={handleSaveInvoice} className="space-y-4">
              {/* Top Form Meta elements */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-stone-50 p-4 rounded-xl border border-stone-200">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600 block">شماره فاکتور (اتوماتیک)</label>
                  <input
                    type="text"
                    value={generateNextInvoiceNo()}
                    className="w-full px-3 py-1.5 bg-stone-200 text-stone-500 font-mono text-left font-bold rounded-lg focus:outline-none"
                    disabled
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600 block">تاریخ ثبت فاکتور (شمسى)</label>
                  <input
                    type="text"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    placeholder="1405/03/20"
                    className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-mono text-center focus:outline-rose-900"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600 block">انبار مورد انتقال</label>
                  <select
                    value={invoiceWarehouseId}
                    onChange={(e) => setInvoiceWarehouseId(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-stone-200 rounded-lg text-xs focus:outline-rose-900"
                    required
                  >
                    {state.warehouses.filter(w => w.isActive).map(wh => (
                      <option key={wh.id} value={wh.id}>{wh.name} ({wh.code})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-600 block">
                    {type === 'incoming' ? 'وارد شده توسط شخص / تامین‌کننده' : 'تحویل به شخص / خریدار نهایی'}
                  </label>
                  <select
                    value={invoicePersonId}
                    onChange={(e) => setInvoicePersonId(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-stone-200 rounded-lg text-xs focus:outline-rose-900"
                    required
                  >
                    <option value="">انتخاب شخص مربوطه...</option>
                    {state.persons.filter(p => p.isActive).map(ps => (
                      <option key={ps.id} value={ps.id}>{ps.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Items Detail Grid Builder */}
              <div className="bg-stone-50/50 p-4 rounded-xl border border-dotted border-stone-300 space-y-3.5">
                <div className="text-xs font-bold text-stone-800 flex items-center gap-1">
                  <PlusCircle className="w-4 h-4 text-rose-900" />
                  <span>آیتم‌های فاکتور را به لیست اضافه کنید:</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5 space-y-1">
                    <label className="text-[10px] text-stone-500 font-semibold">انتخاب کالای فعال</label>
                    <select
                      value={tempProductId}
                      onChange={(e) => setTempProductId(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                    >
                      <option value="">جستجو و انتخاب کالا...</option>
                      {state.products.filter(p => p.isActive).map(pr => (
                        <option key={pr.id} value={pr.id}>{pr.name} ({pr.serial})</option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label className="text-[10px] text-stone-500 font-semibold">تعداد / مقدار</label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        value={tempQty}
                        onChange={(e) => setTempQty(e.target.value)}
                        placeholder="۱۰"
                        className="w-full px-2 py-1 bg-white border border-stone-200 rounded-lg text-xs text-center font-mono font-bold"
                        min="0.001"
                        step="any"
                      />
                      <select
                        value={tempUnitType}
                        onChange={(e) => setTempUnitType(e.target.value as 'primary' | 'secondary')}
                        className="px-1.5 bg-white border border-stone-200 rounded-lg text-[10px]"
                      >
                        <option value="primary">اصلی</option>
                        <option value="secondary">فرعی</option>
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label className="text-[10px] text-stone-500 font-semibold">قیمت فی پایه (ریال)</label>
                    <input
                      type="number"
                      value={tempPrice}
                      onChange={(e) => setTempPrice(e.target.value)}
                      placeholder="۴۵,۰۰۰"
                      className="w-full px-3 py-1 bg-white border border-stone-200 rounded-lg text-xs font-mono text-center"
                      min="0"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <button
                      type="button"
                      onClick={handleAddNewItemToInvoice}
                      className="w-full py-1.5 bg-stone-800 hover:bg-stone-900 text-white font-bold text-xs rounded-lg cursor-pointer"
                    >
                      افزودن
                    </button>
                  </div>
                </div>

                {/* Grid items show */}
                {invoiceItems.length > 0 && (
                  <div className="border border-stone-200 rounded-lg overflow-hidden bg-white">
                    <table className="w-full text-right text-[11px]">
                      <thead>
                        <tr className="bg-stone-100 border-b border-stone-200 font-bold text-stone-600">
                          <th className="p-2">ردیف</th>
                          <th className="p-2">کد</th>
                          <th className="p-2">نام کالا</th>
                          <th className="p-2 text-center">مقدار</th>
                          <th className="p-2 text-center">بهای واحد (ریال)</th>
                          <th className="p-2 text-center">قیمت کل</th>
                          <th className="p-2 text-left">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {invoiceItems.map((it, i) => {
                          const pr = state.products.find(p => p.id === it.productId);
                          const un = state.productUnits.find(u => u.id === pr?.unitId);
                          const unTitle = it.unitType === 'primary' ? un?.name : (un?.secondaryName || un?.name);

                          return (
                            <tr key={it.productId} className="hover:bg-stone-50">
                              <td className="p-2 font-mono text-stone-400">{toPersianDigits(i+1)}</td>
                              <td className="p-2 font-mono font-bold text-stone-900">{toPersianDigits(pr?.serial || '')}</td>
                              <td className="p-2 font-semibold">{pr?.name}</td>
                              <td className="p-2 font-mono text-center font-bold text-stone-900">{formatNumberPersian(it.qty)} {unTitle}</td>
                              <td className="p-2 font-mono text-center text-stone-600">{formatNumberPersian(it.price)}</td>
                              <td className="p-2 font-mono text-center font-bold text-emerald-800">{formatNumberPersian(it.qty * it.price)}</td>
                              <td className="p-2 text-left">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItemFromInvoice(it.productId)}
                                  className="text-stone-400 hover:text-rose-900 rounded p-1"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-stone-600">یادداشت و توضیحات فاکتور سند</label>
                <textarea
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  placeholder="جزئیات بار ارسالی، شماره پلاک ماشین، اطلاعات راننده حمل‌کننده..."
                  rows={2}
                  className="w-full px-3 py-1.5 border border-stone-250 focus:outline-rose-900 rounded-xl text-xs text-right resize-none"
                />
              </div>

              {/* Bottom Submit controls */}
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
                  className="px-6 py-2 bg-rose-900 hover:bg-rose-950 text-white font-black text-xs rounded-lg cursor-pointer shadow-md shadow-rose-900/10"
                >
                  {editingInvoiceId ? 'به‌روزرسانی فاکتور سند' : 'ثبت قطعی و صدور سند انبار'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP DETAIL VIEW: View Invoice Dialog */}
      {viewInvoice && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-3xl flex flex-col p-6 shadow-2xl relative">
            
            {/* Modal Exit */}
            <button 
              onClick={() => setViewInvoice(null)}
              className="absolute top-4 left-4 p-2 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-stone-200 pb-4 mb-4 flex justify-between items-center pr-6">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  {viewInvoice.isIncoming ? 'جزئیات فاکتور سند ورود کالا' : 'جزئیات فاکتور سند خروج کالا'}
                </h3>
                <span className="text-[11px] text-stone-500 font-sans mt-0.5 block">
                  ثبت شده در سیستم انبارداری آریا با حساب‌های آفلاین محلی و هولوگرام تضمینی
                </span>
              </div>
              <div className="text-left select-none">
                <div className="text-xs text-stone-500">شماره فاکتور:</div>
                <div className="font-mono font-bold text-rose-900 text-lg">{toPersianDigits(viewInvoice.invoiceNo)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-stone-50 p-4 rounded-xl text-xs border border-stone-200/80 mb-4 leading-relaxed">
              <div className="space-y-1.5">
                <div><strong>انبار مربوطه:</strong> {getWarehouseName(viewInvoice.warehouseId)}</div>
                <div><strong>تاریخ ثبت سند:</strong> {toJalali(viewInvoice.date)}</div>
              </div>
              <div className="space-y-1.5">
                <div>
                  <strong>
                    {viewInvoice.isIncoming ? 'وارد شده توسط شخص:' : 'تحویل به شخص / خریدار:'}
                  </strong>{' '}
                  {getPersonName(viewInvoice.personId)}
                </div>
                <div><strong>توضیحات فاکتور سند:</strong> {viewInvoice.notes || '—'}</div>
              </div>
            </div>

            <div className="border border-stone-200 rounded-xl overflow-hidden bg-white mb-4">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 font-bold text-stone-600">
                    <th className="p-3 text-center">ردیف</th>
                    <th className="p-3">کد کالا</th>
                    <th className="p-3">نام و شرح کالا</th>
                    <th className="p-3 text-center">مقدار کالا</th>
                    <th className="p-3 text-center">قیمت فی (ریال)</th>
                    <th className="p-3 text-center">قیمت کل ردیف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-800">
                  {viewInvoice.items.map((it: any, k: number) => {
                    const pr = state.products.find(p => p.id === it.productId);
                    const un = state.productUnits.find(u => u.id === pr?.unitId);
                    const unTitle = it.unitType === 'primary' ? un?.name : (un?.secondaryName || un?.name);

                    return (
                      <tr key={it.productId} className="hover:bg-stone-50/40">
                        <td className="p-3 text-center font-mono text-stone-400">{toPersianDigits(k+1)}</td>
                        <td className="p-3 font-mono font-bold text-stone-900">{toPersianDigits(pr?.serial || '')}</td>
                        <td className="p-3 font-semibold">{pr?.name}</td>
                        <td className="p-3 font-mono text-center font-bold text-stone-900">{formatNumberPersian(it.qty)} {unTitle}</td>
                        <td className="p-3 font-mono text-center text-stone-600">{formatNumberPersian(it.price)}</td>
                        <td className="p-3 font-mono text-center font-bold text-emerald-800">{formatNumberPersian(it.qty * it.price)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Print and view trigger footer */}
            <div className="flex gap-2 items-center justify-between pt-3 border-t border-stone-100 mt-2 select-none">
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                بستن پنجره
              </button>
              
              <button
                type="button"
                onClick={() => handlePrintWindow(viewInvoice)}
                className="flex items-center gap-1.5 px-6 py-2 bg-rose-900 hover:bg-rose-950 text-white font-black text-xs rounded-lg cursor-pointer shadow-md shadow-rose-900/15"
              >
                <Printer className="w-4 h-4" />
                <span>پرینت مستقیم فاکتور</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
