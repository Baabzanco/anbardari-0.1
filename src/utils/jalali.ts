/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Pure JavaScript/TypeScript Jalali Date Converter
export function toJalali(date: Date | string | number | null | undefined): string {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const gy = d.getFullYear();
  const gm = d.getMonth() + 1;
  const gd = d.getDate();

  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = (gy <= 1600) ? 0 : 979;
  let gy2 = (gy <= 1600) ? gy : gy - 1600;
  let leap = (gy2 % 4 === 0 && (gy2 % 100 !== 0 || gy2 % 400 === 0)) ? 1 : 0;
  let gd2 = (gm > 2 && leap) ? gd + g_d_m[gm - 1] + 1 : gd + g_d_m[gm - 1];

  let j_day_no = 365 * gy2 + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) - 80 + gd2;
  jy += 33 * Math.floor(j_day_no / 12053);
  j_day_no %= 12053;
  jy += 4 * Math.floor(j_day_no / 1461);
  j_day_no %= 1461;
  jy += Math.floor((j_day_no - 1) / 365);
  if (j_day_no > 365) j_day_no = (j_day_no - 1) % 365;

  let jm = 0;
  let jd = 0;
  if (j_day_no < 186) {
    jm = 1 + Math.floor(j_day_no / 31);
    jd = 1 + (j_day_no % 31);
  } else {
    jm = 7 + Math.floor((j_day_no - 186) / 30);
    jd = 1 + ((j_day_no - 186) % 30);
  }
  
  const pad = (num: number) => num.toString().padStart(2, '0');
  return `${jy}/${pad(jm)}/${pad(jd)}`;
}

export const persianMonths = [
  'فروردین', 'اردیبهشت', 'خرداد',
  'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر',
  'دی', 'بهمن', 'اسفند'
];

export function toJalaliLong(date: Date | string | number | null | undefined): string {
  if (!date) return '';
  const jalaliStr = toJalali(date);
  if (!jalaliStr) return '';
  const [jy, jm, jd] = jalaliStr.split('/').map(Number);
  const monthName = persianMonths[jm - 1] || '';
  return `${jd} ${monthName} ${jy}`;
}

export function todayJalali(): string {
  return toJalali(new Date());
}

// Convert Jalali back to Gregorian date
export function jalaliToGregorian(jy: number, jm: number, jd: number): Date {
  let jy2 = jy - 979;
  let j_day_no = 365 * jy2 + Math.floor(jy2 / 33) * 8 + Math.floor((jy2 % 33 + 3) / 4);
  for (let i = 0; i < jm - 1; ++i) {
    j_day_no += (i < 6) ? 31 : 30;
  }
  j_day_no += jd - 1;
  
  let g_day_no = j_day_no + 79;
  let gy = 1600 + 400 * Math.floor(g_day_no / 146097); /* 146097 = 365*400 + 400/4 - 400/100 + 400/400 */
  g_day_no %= 146097;
  
  let leap = 1;
  if (g_day_no >= 36525) { /* 36525 = 365*100 + 100/4 */
    g_day_no--;
    gy += 100 * Math.floor(g_day_no / 36524); /* 36524 = 365*100 + 100/4 - 1 */
    g_day_no %= 36524;
    if (g_day_no >= 365) {
      g_day_no++;
    } else {
      leap = 0;
    }
  }
  
  gy += 4 * Math.floor(g_day_no / 1461); /* 1461 = 365*4 + 1 */
  g_day_no %= 1461;
  
  if (g_day_no >= 366) {
    leap = 0;
    g_day_no--;
    gy += Math.floor(g_day_no / 365);
    g_day_no %= 365;
  }
  
  let i;
  const g_d_m = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (i = 1; i <= 12; ++i) {
    let m_days = g_d_m[i];
    if (i === 2 && leap === 1) m_days = 29;
    if (g_day_no < m_days) break;
    g_day_no -= m_days;
  }
  
  const gm = i;
  const gd = g_day_no + 1;
  return new Date(gy, gm - 1, gd);
}

// Parses string like "1405/03/20" into Gregorian string YYYY-MM-DD
export function jalaliStringToGregorianStr(shamsiStr: string): string {
  const clean = shamsiStr.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString());
  const parts = clean.split('/').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return new Date().toISOString().split('T')[0];
  }
  const date = jalaliToGregorian(parts[0], parts[1], parts[2]);
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Convert English numbers to Persian digits
export function toPersianDigits(text: string | number | null | undefined): string {
  if (text === null || text === undefined) return '';
  const str = text.toString();
  const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/[0-9]/g, (w) => persian[+w]);
}

// Utility to format numbers with thousand separators in Persian
export function formatNumberPersian(num: number | null | undefined): string {
  if (num === null || num === undefined) return '۰';
  const parts = num.toString().split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const formatted = parts.join('.');
  return toPersianDigits(formatted);
}
