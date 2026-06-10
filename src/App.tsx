/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, ChangeEvent } from 'react';
import { 
  Lock, LayoutDashboard, Bookmark, Settings, ArrowDownLeft, ArrowUpRight, 
  Workflow, FileBarChart2, HardDriveUpload, HardDriveDownload, LogOut, ShieldAlert, CheckCircle2, ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Import our layouts & modules
import { AppState } from './types';
import { loadAppState, saveAppState } from './utils/storage';
import { toJalali, todayJalali, toPersianDigits } from './utils/jalali';

import Login from './components/Login';
import DefinitionsPanel from './components/DefinitionsPanel';
import ProductsPanel from './components/ProductsPanel';
import ProductsList from './components/ProductsList';
import GoodsMovementPanel from './components/GoodsMovementPanel';
import ProductionPanel from './components/ProductionPanel';
import ReportsPanel from './components/ReportsPanel';

type MainTab = 'products-list' | 'definitions' | 'products-setup' | 'incoming' | 'outgoing' | 'production' | 'reports';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [state, setState] = useState<AppState>(loadAppState());
  const [activeTab, setActiveTab] = useState<MainTab>('products-list');

  // Verify auth on mount
  useEffect(() => {
    const auth = localStorage.getItem('isAuthenticated');
    if (auth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    setIsAuthenticated(false);
  };

  const handleStateChange = (newState: AppState) => {
    setState(newState);
    saveAppState(newState);
  };

  // BACKUP EXPORTER (Offline file downloader)
  const handleDownloadBackup = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
      const downloadAnchor = document.createElement('a');
      const dateStr = todayJalali().replace(/\//g, '-');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `بکاپ_انبارداری_آریا_${dateStr}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (e) {
      alert('خطا در بارگذاری فایل پشتیبان!');
    }
  };

  // BACKUP RESTORE (Local File uploader/parser)
  const handleUploadBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const result = event.target?.result as string;
        const parsed = JSON.parse(result);

        // Simple schema validation
        const hasProducts = Array.isArray(parsed.products);
        const hasUnits = Array.isArray(parsed.productUnits);
        const hasGroups = Array.isArray(parsed.productGroups);

        if (hasProducts && hasUnits && hasGroups) {
          handleStateChange(parsed);
          alert('اطلاعات پایگاه داده بکاپ با موفقیت بازیابی شد!');
        } else {
          alert('فایل پشتیبان انتخاب شده نامعتبر یا ناسازگار است!');
        }
      } catch (err) {
        alert('خطا در خواندن فایل بکاپ. لطفا فایل جی‌سون سالم آپلود فرمایید.');
      }
    };
    fileReader.readAsText(file);
  };

  // If not authenticated, force the gorgeous Crimson login page
  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen flex bg-stone-50 select-none antialiased">
      {/* Hidden input for backup upload */}
      <input 
        type="file" 
        id="backup-file-input" 
        className="hidden" 
        accept=".json" 
        onChange={handleUploadBackup} 
      />

      {/* SIDEBAR MAIN MENU (Crimson Minimalist) */}
      <aside className="w-64 bg-stone-900 text-stone-250 flex flex-col justify-between shrink-0 border-l border-stone-850/30 no-print">
        <div>
          {/* Logo Brand Brandings */}
          <div className="p-6 border-b border-stone-850 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-900 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-rose-900/20">
              آریا
            </div>
            <div>
              <h1 className="font-bold text-sm text-white tracking-tight">نرم افزار انبارداری آریا</h1>
              <span className="text-[10px] text-stone-400 mt-0.5 block font-sans">پنل یکپارچه مدیریت کالا</span>
            </div>
          </div>

          {/* Quick Stats Sidebar overview */}
          <div className="px-5 py-4 border-b border-rose-950/20 bg-stone-950/20 text-[11px] font-sans text-stone-400 flex justify-between items-center">
            <span>تاریخ شمسی امروز:</span>
            <span className="font-mono text-stone-300 font-bold">{toPersianDigits(todayJalali())}</span>
          </div>

          {/* Nav Links */}
          <nav className="p-3.5 space-y-1">
            <div className="text-[10px] font-bold text-stone-500 px-3.5 pb-1.5 uppercase tracking-wider">داشبورد و کالاها</div>
            <button
              onClick={() => setActiveTab('products-list')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === 'products-list' 
                  ? 'bg-rose-900 text-white shadow-md shadow-rose-950/20' 
                  : 'hover:bg-stone-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>صفحه کالاها (موجودی لحظه‌ای)</span>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" />
            </button>

            <div className="text-[10px] font-bold text-stone-500 px-3.5 pt-4 pb-1.5 uppercase tracking-wider">منوهای تعاریف مبدا</div>
            <button
              onClick={() => setActiveTab('definitions')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === 'definitions' 
                  ? 'bg-rose-900 text-white shadow-md shadow-rose-950/20' 
                  : 'hover:bg-stone-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 shrink-0" />
                <span>منوی تعاریف پایه</span>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" />
            </button>

            <button
              onClick={() => setActiveTab('products-setup')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === 'products-setup' 
                  ? 'bg-rose-900 text-white shadow-md shadow-rose-950/20' 
                  : 'hover:bg-stone-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Bookmark className="w-4 h-4 shrink-0" />
                <span>منوی کالاها و فرمول ساخت</span>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" />
            </button>

            <div className="text-[10px] font-bold text-stone-500 px-3.5 pt-4 pb-1.5 uppercase tracking-wider">تراکنش‌های کارکردی</div>
            
            <button
              onClick={() => setActiveTab('incoming')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === 'incoming' 
                  ? 'bg-rose-900 text-white shadow-md shadow-rose-950/20' 
                  : 'hover:bg-stone-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-2.5 text-emerald-500 focus-within:text-white">
                <ArrowDownLeft className="w-4 h-4 shrink-0" />
                <span className="text-stone-300">صفحه ورود کالا</span>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" />
            </button>

            <button
              onClick={() => setActiveTab('outgoing')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === 'outgoing' 
                  ? 'bg-rose-900 text-white shadow-md shadow-rose-950/20' 
                  : 'hover:bg-stone-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-2.5 text-rose-500">
                <ArrowUpRight className="w-4 h-4 shrink-0" />
                <span className="text-stone-300">صفحه خروج کالا</span>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" />
            </button>

            <button
              onClick={() => setActiveTab('production')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === 'production' 
                  ? 'bg-rose-900 text-white shadow-md shadow-rose-950/20' 
                  : 'hover:bg-stone-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Workflow className="w-4 h-4 shrink-0" />
                <span>صفحه تولید کالا (BOM)</span>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" />
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                activeTab === 'reports' 
                  ? 'bg-rose-900 text-white shadow-md shadow-rose-950/20' 
                  : 'hover:bg-stone-800/40 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileBarChart2 className="w-4 h-4 shrink-0" />
                <span>گزارشات و گردش کالا</span>
              </div>
              <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" />
            </button>
          </nav>
        </div>

        {/* BOTTOM UTILITY ACTIONS: Backups / Restores / Sign-Out */}
        <div className="p-3.5 space-y-1.5 border-t border-stone-850">
          <button
            onClick={handleDownloadBackup}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11px] font-bold text-stone-300 hover:text-white hover:bg-stone-800/50 cursor-pointer transition-colors"
            title="دانلود نسخه پشتیبان آفلاین JSON"
          >
            <HardDriveDownload className="w-4 h-4 text-rose-500 shrink-0" />
            <span>تهیه نسخه پشتیبان (دانلود)</span>
          </button>

          <button
            onClick={() => document.getElementById('backup-file-input')?.click()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[11px] font-bold text-stone-300 hover:text-white hover:bg-stone-800/50 cursor-pointer transition-colors"
            title="آپلود فایل پشتیبان جهت بازگردانی اطلاعات"
          >
            <HardDriveUpload className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>بازیابی نسخه پشتیبان</span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 mt-2 rounded-xl text-[11px] font-bold text-rose-450 hover:text-rose-400 hover:bg-rose-950/20 cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
            <span>خروج از پنل مدیریت (Sign Out)</span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEWPORT (RTL Canvas Container) */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* Top Floating App Bar (No-Print) */}
        <header className="h-16 bg-white border-b border-stone-200/80 px-8 flex items-center justify-between shrink-0 no-print select-none">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-stone-500">پایگاه داده محلی متصل و فعال است (آفلاین کامل)</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-left">
              <span className="text-[10px] text-stone-400 font-sans block">حساب ادمین لایسنس‌دار</span>
              <span className="text-xs font-bold text-stone-850">مدیر اصلی (Admin)</span>
            </div>
            <div className="w-9 h-9 rounded-full bg-rose-900/10 text-rose-900 flex items-center justify-center font-bold text-xs ring-2 ring-stone-100">
              AD
            </div>
          </div>
        </header>

        {/* Central Content Canvas */}
        <div className="flex-1 p-8 overflow-y-auto print:p-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-7xl mx-auto"
            >
              {activeTab === 'products-list' && (
                <ProductsList state={state} />
              )}
              {activeTab === 'definitions' && (
                <DefinitionsPanel state={state} onChange={handleStateChange} />
              )}
              {activeTab === 'products-setup' && (
                <ProductsPanel state={state} onChange={handleStateChange} />
              )}
              {activeTab === 'incoming' && (
                <GoodsMovementPanel state={state} onChange={handleStateChange} type="incoming" />
              )}
              {activeTab === 'outgoing' && (
                <GoodsMovementPanel state={state} onChange={handleStateChange} type="outgoing" />
              )}
              {activeTab === 'production' && (
                <ProductionPanel state={state} onChange={handleStateChange} />
              )}
              {activeTab === 'reports' && (
                <ReportsPanel state={state} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
