/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from 'react';
import { AppState, PersonGroup, Person, Warehouse, ProductUnit } from '../types';
import { 
  Users, User, Home, Scale, Plus, Trash2, Edit2, Check, X, Info
} from 'lucide-react';
import { formatNumberPersian, toPersianDigits } from '../utils/jalali';

interface DefinitionsPanelProps {
  state: AppState;
  onChange: (newState: AppState) => void;
}

type SubTab = 'person-groups' | 'persons' | 'warehouses' | 'units';

export default function DefinitionsPanel({ state, onChange }: DefinitionsPanelProps) {
  const [activeTab, setActiveTab] = useState<SubTab>('person-groups');

  // Unified editing IDs
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [groupName, setGroupName] = useState('');
  const [personName, setPersonName] = useState('');
  const [personGroupId, setPersonGroupId] = useState('');
  const [personPhone, setPersonPhone] = useState('');
  const [warehouseName, setWarehouseName] = useState('');
  const [warehouseCode, setWarehouseCode] = useState('');
  const [unitName, setUnitName] = useState('');
  const [unitSecondary, setUnitSecondary] = useState('');
  const [unitRatio, setUnitRatio] = useState('');

  // Save utility
  const updateState = (key: keyof AppState, data: any) => {
    onChange({
      ...state,
      [key]: data
    });
  };

  // Add handlers
  const handleAddPersonGroup = (e: FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const newGroup: PersonGroup = {
      id: `pg-${Date.now()}`,
      name: groupName.trim()
    };
    updateState('personGroups', [...state.personGroups, newGroup]);
    setGroupName('');
  };

  const handleAddPerson = (e: FormEvent) => {
    e.preventDefault();
    if (!personName.trim() || !personGroupId) return;
    const newPerson: Person = {
      id: `p-${Date.now()}`,
      name: personName.trim(),
      personGroupId,
      phone: personPhone.trim() || undefined,
      isActive: true
    };
    updateState('persons', [...state.persons, newPerson]);
    setPersonName('');
    setPersonPhone('');
  };

  const handleAddWarehouse = (e: FormEvent) => {
    e.preventDefault();
    if (!warehouseName.trim() || !warehouseCode.trim()) return;
    const newWarehouse: Warehouse = {
      id: `w-${Date.now()}`,
      name: warehouseName.trim(),
      code: warehouseCode.trim().toUpperCase(),
      isActive: true
    };
    updateState('warehouses', [...state.warehouses, newWarehouse]);
    setWarehouseName('');
    setWarehouseCode('');
  };

  const handleAddUnit = (e: FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) return;
    const newUnit: ProductUnit = {
      id: `u-${Date.now()}`,
      name: unitName.trim(),
      secondaryName: unitSecondary.trim() || undefined,
      ratio: unitSecondary.trim() ? (Number(unitRatio) || 1) : undefined
    };
    updateState('productUnits', [...state.productUnits, newUnit]);
    setUnitName('');
    setUnitSecondary('');
    setUnitRatio('');
  };

  // Delete handlers
  const handleDelete = (key: keyof AppState, id: string) => {
    if (confirm('آیا از حذف این مورد اطمینان دارید؟')) {
      const filtered = (state[key] as any[]).filter(item => item.id !== id);
      updateState(key, filtered);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-stone-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">منوی تعاریف پایه</h2>
          <p className="text-xs text-stone-500 mt-1">اطلاعات پایه، اشخاص، انبارها و واحدهای سنجش کالا را در این بخش مدیریت کنید.</p>
        </div>

        {/* Sub-Tabs Nav */}
        <div className="flex bg-stone-100 p-0.5 rounded-xl border border-stone-200">
          <button
            onClick={() => { setActiveTab('person-groups'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'person-groups' 
                ? 'bg-white text-rose-900 shadow-sm' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>گروه اشخاص</span>
          </button>
          <button
            onClick={() => { setActiveTab('persons'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'persons' 
                ? 'bg-white text-rose-900 shadow-sm' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>اشخاص</span>
          </button>
          <button
            onClick={() => { setActiveTab('warehouses'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'warehouses' 
                ? 'bg-white text-rose-900 shadow-sm' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>انبارها</span>
          </button>
          <button
            onClick={() => { setActiveTab('units'); setEditingId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-all ${
              activeTab === 'units' 
                ? 'bg-white text-rose-900 shadow-sm' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>واحدهای کالا</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB CONTENTS */}

      {/* 1. PERSON GROUPS */}
      {activeTab === 'person-groups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Quick Add Form */}
          <div className="bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-stone-950 text-sm border-b border-stone-100 pb-2">تعریف گروه اشخاص جدید</h3>
            <form onSubmit={handleAddPersonGroup} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">نام گروه اشخاص</label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="مانند: تامین کنندگان آرد، خریداران عمده"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-right"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-md shadow-rose-900/5 hover:translate-y-[-1px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت گروه جدید</span>
              </button>
            </form>
          </div>

          {/* List Table */}
          <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">لیست گروه‌های اشخاص تعریف شده</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-stone-55 border-b border-stone-200 text-stone-600 text-[11px] font-semibold">
                    <th className="p-3">ردیف</th>
                    <th className="p-3">عنوان گروه</th>
                    <th className="p-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {state.personGroups.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-stone-400">هیچ گروه اشخاصی تعریف نشده است.</td>
                    </tr>
                  ) : (
                    state.personGroups.map((g, i) => (
                      <tr key={g.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="p-3 font-mono text-stone-500">{toPersianDigits(i + 1)}</td>
                        <td className="p-3 font-medium">
                          {editingId === g.id ? (
                            <input
                              type="text"
                              value={g.name}
                              onChange={(e) => {
                                const updated = state.personGroups.map(item => 
                                  item.id === g.id ? { ...item, name: e.target.value } : item
                                );
                                updateState('personGroups', updated);
                              }}
                              className="px-2 py-1 border border-stone-300 rounded text-xs text-right bg-white focus:outline-rose-900"
                            />
                          ) : g.name}
                        </td>
                        <td className="p-3 text-left">
                          <div className="flex items-center justify-end gap-1.5">
                            {editingId === g.id ? (
                              <button 
                                onClick={() => setEditingId(null)}
                                className="text-emerald-700 hover:bg-emerald-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                                title="تایید"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            ) : (
                              <button 
                                onClick={() => setEditingId(g.id)}
                                className="text-stone-600 hover:bg-stone-100 p-1.5 rounded-lg transition-colors cursor-pointer"
                                title="ویرایش"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button 
                              onClick={() => handleDelete('personGroups', g.id)}
                              className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg transition-all cursor-pointer"
                              title="حذف"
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
        </div>
      )}

      {/* 2. PERSONS */}
      {activeTab === 'persons' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Quick Add Form */}
          <div className="bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-stone-950 text-sm border-b border-stone-100 pb-2">تعریف شخص جدید</h3>
            <form onSubmit={handleAddPerson} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">نام و نام خانوادگی شخص</label>
                <input
                  type="text"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="مانند: حسن پورحسینی"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-right"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">گروه اشخاص</label>
                <select
                  value={personGroupId}
                  onChange={(e) => setPersonGroupId(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-right"
                  required
                >
                  <option value="">انتخاب گروه شخص...</option>
                  {state.personGroups.map(pg => (
                    <option key={pg.id} value={pg.id}>{pg.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">شماره همراه تماس (اختیاری)</label>
                <input
                  type="text"
                  value={personPhone}
                  onChange={(e) => setPersonPhone(e.target.value)}
                  placeholder="مانند: 09123456789"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-left font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-md shadow-rose-900/5 hover:translate-y-[-1px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت شخص جدید</span>
              </button>
            </form>
          </div>

          {/* List Table */}
          <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">لیست اشخاص</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-stone-55 border-b border-stone-200 text-stone-600 text-[11px] font-semibold">
                    <th className="p-3">ردیف</th>
                    <th className="p-3">نام و خانوادگی</th>
                    <th className="p-3">گروه شخص</th>
                    <th className="p-3">شماره تماس</th>
                    <th className="p-3">وضعیت</th>
                    <th className="p-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {state.persons.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-stone-400">هیچ شخصی تعریف نشده است.</td>
                    </tr>
                  ) : (
                    state.persons.map((p, i) => {
                      const group = state.personGroups.find(g => g.id === p.personGroupId);
                      return (
                        <tr key={p.id} className="hover:bg-stone-50/50 transition-colors">
                          <td className="p-3 font-mono text-stone-500">{toPersianDigits(i + 1)}</td>
                          <td className="p-3 font-medium">
                            {editingId === p.id ? (
                              <input
                                type="text"
                                value={p.name}
                                onChange={(e) => {
                                  const updated = state.persons.map(item => 
                                    item.id === p.id ? { ...item, name: e.target.value } : item
                                  );
                                  updateState('persons', updated);
                                }}
                                className="px-2 py-1 border border-stone-300 rounded text-xs text-right bg-white focus:outline-rose-900"
                              />
                            ) : p.name}
                          </td>
                          <td className="p-3 text-stone-600">
                            {editingId === p.id ? (
                              <select
                                value={p.personGroupId}
                                onChange={(e) => {
                                  const updated = state.persons.map(item => 
                                    item.id === p.id ? { ...item, personGroupId: e.target.value } : item
                                  );
                                  updateState('persons', updated);
                                }}
                                className="px-2 py-1 border border-stone-300 rounded text-xs bg-white focus:outline-rose-900"
                              >
                                {state.personGroups.map(pg => (
                                  <option key={pg.id} value={pg.id}>{pg.name}</option>
                                ))}
                              </select>
                            ) : group?.name || 'نامشخص'}
                          </td>
                          <td className="p-3 font-mono text-stone-600">
                            {editingId === p.id ? (
                              <input
                                type="text"
                                value={p.phone || ''}
                                onChange={(e) => {
                                  const updated = state.persons.map(item => 
                                    item.id === p.id ? { ...item, phone: e.target.value } : item
                                  );
                                  updateState('persons', updated);
                                }}
                                className="px-2 py-1 border border-stone-300 rounded text-xs text-left bg-white focus:outline-rose-900 font-mono"
                              />
                            ) : p.phone ? toPersianDigits(p.phone) : '—'}
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => {
                                const updated = state.persons.map(item => 
                                  item.id === p.id ? { ...item, isActive: !item.isActive } : item
                                );
                                updateState('persons', updated);
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                                p.isActive 
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                              }`}
                            >
                              {p.isActive ? 'فعال' : 'غیرفعال'}
                            </button>
                          </td>
                          <td className="p-3 text-left">
                            <div className="flex items-center justify-end gap-1.5">
                              {editingId === p.id ? (
                                <button 
                                  onClick={() => setEditingId(null)}
                                  className="text-emerald-700 hover:bg-emerald-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                                  title="تایید"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              ) : (
                                <button 
                                  onClick={() => setEditingId(p.id)}
                                  className="text-stone-600 hover:bg-stone-100 p-1.5 rounded-lg transition-colors cursor-pointer"
                                  title="ویرایش"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button 
                                onClick={() => handleDelete('persons', p.id)}
                                className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg transition-all cursor-pointer"
                                title="حذف"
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
        </div>
      )}

      {/* 3. WAREHOUSES */}
      {activeTab === 'warehouses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Quick Add Form */}
          <div className="bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-stone-950 text-sm border-b border-stone-100 pb-2">تعریف انبار جدید</h3>
            <form onSubmit={handleAddWarehouse} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">کد انبار (غیر قابل تغییر)</label>
                <input
                  type="text"
                  value={warehouseCode}
                  onChange={(e) => setWarehouseCode(e.target.value)}
                  placeholder="مانند: W-03، CENTRAL"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-left font-mono"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">نام انبار</label>
                <input
                  type="text"
                  value={warehouseName}
                  onChange={(e) => setWarehouseName(e.target.value)}
                  placeholder="مانند: انبار مواد بسته‌بندی پلاستیکی"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-right"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-md shadow-rose-900/5 hover:translate-y-[-1px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت انبار جدید</span>
              </button>
            </form>
          </div>

          {/* List Table */}
          <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">لیست انبارها</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-stone-55 border-b border-stone-200 text-stone-600 text-[11px] font-semibold">
                    <th className="p-3">ردیف</th>
                    <th className="p-3">کد انبار</th>
                    <th className="p-3">عنوان انبار</th>
                    <th className="p-3">وضعیت</th>
                    <th className="p-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {state.warehouses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-stone-400">هیچ انباری تعریف نشده است.</td>
                    </tr>
                  ) : (
                    state.warehouses.map((w, i) => (
                      <tr key={w.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="p-3 font-mono text-stone-500">{toPersianDigits(i + 1)}</td>
                        <td className="p-3 font-mono text-stone-900 font-bold">{toPersianDigits(w.code)}</td>
                        <td className="p-3 font-medium">
                          {editingId === w.id ? (
                            <input
                              type="text"
                              value={w.name}
                              onChange={(e) => {
                                const updated = state.warehouses.map(item => 
                                  item.id === w.id ? { ...item, name: e.target.value } : item
                                );
                                updateState('warehouses', updated);
                              }}
                              className="px-2 py-1 border border-stone-300 rounded text-xs text-right bg-white focus:outline-rose-900"
                            />
                          ) : w.name}
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => {
                              const updated = state.warehouses.map(item => 
                                item.id === w.id ? { ...item, isActive: !item.isActive } : item
                              );
                              updateState('warehouses', updated);
                            }}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                              w.isActive 
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {w.isActive ? 'فعال' : 'غیرفعال'}
                          </button>
                        </td>
                        <td className="p-3 text-left">
                          <div className="flex items-center justify-end gap-1.5">
                            {editingId === w.id ? (
                              <button 
                                onClick={() => setEditingId(null)}
                                className="text-emerald-700 hover:bg-emerald-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                                title="تایید"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            ) : (
                              <button 
                                onClick={() => setEditingId(w.id)}
                                className="text-stone-600 hover:bg-stone-100 p-1.5 rounded-lg transition-colors cursor-pointer"
                                title="ویرایش"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button 
                              onClick={() => handleDelete('warehouses', w.id)}
                              className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg transition-all cursor-pointer"
                              title="حذف"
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
        </div>
      )}

      {/* 4. UNITS & CONVERSIONS */}
      {activeTab === 'units' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Quick Add Form */}
          <div className="bg-white border border-stone-200/80 rounded-xl p-5 shadow-sm space-y-4">
            <div className="border-b border-stone-100 pb-2">
              <h3 className="font-bold text-stone-950 text-sm">تعریف واحد جدید با تبدیل</h3>
              <p className="text-[10px] text-stone-500 mt-0.5">امکان تعریف همزمان دو واحد فرعی به همراه ضریب تبدیل عددی</p>
            </div>
            <form onSubmit={handleAddUnit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">واحد اصلی (بزرگتر/مبنا)</label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="مانند: کیلوگرم، کارتن، متر، لیتر"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-right"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-stone-600">واحد فرعی/مجزای دوم (اختیاری)</label>
                <input
                  type="text"
                  value={unitSecondary}
                  onChange={(e) => setUnitSecondary(e.target.value)}
                  placeholder="مانند: گرم، عدد، سانتی‌متر"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-lg text-xs transition-all text-right"
                />
              </div>

              {unitSecondary.trim() && (
                <div className="bg-rose-50/50 p-3 rounded-lg border border-rose-100/50 space-y-2">
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-rose-950">
                    <Info className="w-3 h-3 shrink-0" />
                    <span>ضریب تبدیل واحدها را تعیین کنید:</span>
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-stone-700">
                    <span>۱ {unitName || 'واحد اصلی'} برابر است با</span>
                    <input
                      type="number"
                      value={unitRatio}
                      onChange={(e) => setUnitRatio(e.target.value)}
                      placeholder="1000"
                      className="w-20 px-2 py-1 bg-white border border-stone-200 focus:outline-none focus:border-rose-900 rounded-md text-center font-mono font-bold"
                      min="0.001"
                      step="any"
                      required
                    />
                    <span>{unitSecondary}</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2 bg-rose-900 hover:bg-rose-950 text-white font-medium text-xs rounded-lg cursor-pointer flex items-center justify-center gap-1.5 transition-all shadow-md shadow-rose-900/5 hover:translate-y-[-1px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ثبت واحد جدید</span>
              </button>
            </form>
          </div>

          {/* List Table */}
          <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-stone-100">
              <h3 className="font-bold text-stone-900 text-sm">لیست واحدهای سنجش و فرمول‌های تبدیل</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-stone-55 border-b border-stone-200 text-stone-600 text-[11px] font-semibold">
                    <th className="p-3">ردیف</th>
                    <th className="p-3">واحد اصلی (پایه)</th>
                    <th className="p-3">واحد فرعی (دوم)</th>
                    <th className="p-3">ضریب تبدیل واحد پایه</th>
                    <th className="p-3">فرمول تبدیل</th>
                    <th className="p-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs text-stone-800">
                  {state.productUnits.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-stone-400">هیچ واحد کالایی تعریف نشده است.</td>
                    </tr>
                  ) : (
                    state.productUnits.map((u, i) => (
                      <tr key={u.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="p-3 font-mono text-stone-500">{toPersianDigits(i + 1)}</td>
                        <td className="p-3 font-bold text-stone-900">
                          {editingId === u.id ? (
                            <input
                              type="text"
                              value={u.name}
                              onChange={(e) => {
                                const updated = state.productUnits.map(item => 
                                  item.id === u.id ? { ...item, name: e.target.value } : item
                                );
                                updateState('productUnits', updated);
                              }}
                              className="px-2 py-1 border border-stone-300 rounded text-xs text-right bg-white focus:outline-rose-900 w-24"
                            />
                          ) : u.name}
                        </td>
                        <td className="p-3">
                          {editingId === u.id ? (
                            <input
                              type="text"
                              value={u.secondaryName || ''}
                              onChange={(e) => {
                                const updated = state.productUnits.map(item => 
                                  item.id === u.id ? { ...item, secondaryName: e.target.value || undefined } : item
                                );
                                updateState('productUnits', updated);
                              }}
                              className="px-2 py-1 border border-stone-300 rounded text-xs text-right bg-white focus:outline-rose-900 w-24"
                              placeholder="مورد فرعی"
                            />
                          ) : u.secondaryName || '—'}
                        </td>
                        <td className="p-3 font-mono text-stone-700">
                          {editingId === u.id ? (
                            u.secondaryName ? (
                              <input
                                type="number"
                                value={u.ratio || ''}
                                onChange={(e) => {
                                  const updated = state.productUnits.map(item => 
                                    item.id === u.id ? { ...item, ratio: Number(e.target.value) || 1 } : item
                                  );
                                  updateState('productUnits', updated);
                                }}
                                className="px-2 py-1 border border-stone-300 rounded text-xs text-center bg-white focus:outline-rose-900 w-20 font-mono"
                              />
                            ) : '—'
                          ) : u.secondaryName ? formatNumberPersian(u.ratio) : '—'}
                        </td>
                        <td className="p-3 text-stone-500 font-medium">
                          {u.secondaryName && u.ratio ? (
                            <span>
                              ۱ {u.name} = {formatNumberPersian(u.ratio)} {u.secondaryName}
                            </span>
                          ) : (
                            <span className="text-stone-400">ساده (بدون تبدیل)</span>
                          )}
                        </td>
                        <td className="p-3 text-left">
                          <div className="flex items-center justify-end gap-1.5">
                            {editingId === u.id ? (
                              <button 
                                onClick={() => setEditingId(null)}
                                className="text-emerald-700 hover:bg-emerald-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                                title="تایید"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            ) : (
                              <button 
                                onClick={() => setEditingId(u.id)}
                                className="text-stone-600 hover:bg-stone-100 p-1.5 rounded-lg transition-colors cursor-pointer"
                                title="ویرایش"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button 
                              onClick={() => handleDelete('productUnits', u.id)}
                              className="text-stone-400 hover:text-rose-900 hover:bg-rose-50 p-1.5 rounded-lg transition-all cursor-pointer"
                              title="حذف"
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
        </div>
      )}
    </div>
  );
}
