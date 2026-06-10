/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from 'react';
import { Lock, User, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginProps {
  onLoginSuccess: () => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Simulate standard security verification
    setTimeout(() => {
      if (username.trim() === 'admin' && password === '123456') {
        localStorage.setItem('isAuthenticated', 'true');
        onLoginSuccess();
      } else {
        setError('نام کاربری یا کلمه عبور اشتباه است.');
      }
      setLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 select-none relative overflow-hidden">
      {/* Background elegant accents */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-rose-900/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-stone-900/5 rounded-full blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md bg-white border border-stone-200/80 rounded-2xl shadow-xl shadow-stone-100 p-8 z-10"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-900/10 text-rose-900 mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">سامانه یکپارچه انبارداری آریا</h1>
          <p className="text-stone-500 text-sm mt-1.5">جهت دسترسی به پنل مدیریت وارد حساب خود شوید</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2.5 bg-rose-50 border border-rose-150 p-3.5 rounded-xl text-rose-900 text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          <div className="space-y-2">
            <label className="text-[13px] font-medium text-stone-700 block">نام کاربری (admin)</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 pointer-events-none">
                <User className="w-4.5 h-4.5" />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="نام کاربری را وارد کنید"
                className="w-full pr-10 pl-4 py-2.5 bg-stone-50/50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-xl text-stone-900 text-sm transition-all placeholder:text-stone-400 text-right"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[13px] font-medium text-stone-700 block">رمز عبور (123456)</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 pointer-events-none">
                <Lock className="w-4.5 h-4.5" />
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pr-10 pl-4 py-2.5 bg-stone-50/50 border border-stone-200 focus:border-rose-900 focus:bg-white focus:outline-none rounded-xl text-stone-900 text-sm transition-all placeholder:text-stone-400 text-left"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 mt-2 bg-rose-900 hover:bg-rose-950 active:bg-rose-950 text-white font-medium text-sm rounded-xl shadow-lg shadow-rose-900/10 cursor-pointer flex items-center justify-center gap-2 transition-all disabled:opacity-55"
          >
            {loading ? (
              <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />
            ) : (
              <>
                <CheckCircle2 className="w-4.5 h-4.5" />
                <span>ورود به سیستم</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-stone-100 text-center">
          <p className="text-xs text-stone-400">طراحی شده تحت وب با فریم‌ورک‌های فوق سریع و کاربری کاملاً آفلاین</p>
        </div>
      </motion.div>
    </div>
  );
}
