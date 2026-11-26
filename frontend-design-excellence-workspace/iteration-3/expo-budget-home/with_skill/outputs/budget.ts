/**
 * Budget data, money formatting and date helpers for the home screen.
 * Sample data stands in for your store (Zustand, SQLite, a query hook); swap `sampleTransactions`
 * for the real source and keep the helpers.
 */
import type { ComponentProps } from 'react';
import type { Feather } from '@expo/vector-icons';

export type FeatherName = ComponentProps<typeof Feather>['name'];

export type CategoryId = 'food' | 'groceries' | 'transport' | 'bills' | 'shopping' | 'other';

export type Category = { id: CategoryId; label: string; icon: FeatherName };

export const CATEGORIES: Category[] = [
  { id: 'food', label: 'Food', icon: 'coffee' },
  { id: 'groceries', label: 'Groceries', icon: 'shopping-bag' },
  { id: 'transport', label: 'Transport', icon: 'navigation' },
  { id: 'bills', label: 'Bills', icon: 'file-text' },
  { id: 'shopping', label: 'Shopping', icon: 'tag' },
  { id: 'other', label: 'Other', icon: 'more-horizontal' },
];

export const categoryById = (id: CategoryId): Category =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export type Transaction = {
  id: string;
  amount: number; // whole rupees
  category: CategoryId;
  note: string;
  at: Date;
};

export const MONTHLY_BUDGET = 45000;

// ---------- formatting ----------

const LOCALE = 'en-IN';
const money = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const time = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });
const dayShort = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });
const weekdayDay = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', day: 'numeric' });
const monthLong = new Intl.DateTimeFormat(LOCALE, { month: 'long' });

/** ₹1,23,456 (Indian grouping), never with paise. */
export const formatMoney = (n: number) => money.format(Math.round(n));
export const formatTime = (d: Date) => time.format(d).toLowerCase();
export const formatMonth = (d: Date) => monthLong.format(d);
export const formatWeekdayDay = (d: Date) => weekdayDay.format(d);

// ---------- dates ----------

export const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

export const sameMonth = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

export const sameDay = (a: Date, b: Date) => sameMonth(a, b) && a.getDate() === b.getDate();

export function dayLabel(d: Date, now: Date): string {
  if (sameDay(d, now)) return 'Today';
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (sameDay(d, y)) return 'Yesterday';
  return dayShort.format(d);
}

export type DayGroup = { key: string; date: Date; total: number; items: Transaction[] };

/** Newest day first, newest entry first within a day. */
export function groupByDay(txs: Transaction[]): DayGroup[] {
  const sorted = [...txs].sort((a, b) => b.at.getTime() - a.at.getTime());
  const groups: DayGroup[] = [];
  for (const tx of sorted) {
    const key = `${tx.at.getFullYear()}-${tx.at.getMonth()}-${tx.at.getDate()}`;
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      g = { key, date: tx.at, total: 0, items: [] };
      groups.push(g);
    }
    g.items.push(tx);
    g.total += tx.amount;
  }
  return groups;
}

// ---------- sample data ----------

const TEMPLATES: { note: string; category: CategoryId; amount: number }[] = [
  { note: 'Chai and samosa, office canteen', category: 'food', amount: 60 },
  { note: 'Uber to Andheri', category: 'transport', amount: 286 },
  { note: 'BigBasket order', category: 'groceries', amount: 1240 },
  { note: 'Swiggy, dinner', category: 'food', amount: 512 },
  { note: 'Metro card top-up', category: 'transport', amount: 500 },
  { note: 'Vegetables, Saturday market', category: 'groceries', amount: 340 },
  { note: 'Lunch with Rhea', category: 'food', amount: 860 },
  { note: 'Decathlon, running socks', category: 'shopping', amount: 699 },
  { note: 'Auto home', category: 'transport', amount: 74 },
  { note: 'Pharmacy', category: 'other', amount: 418 },
];

/** Deterministic month of spending up to `now`, so the screen looks the same every run. */
export function sampleTransactions(now: Date): Transaction[] {
  const out: Transaction[] = [];
  const y = now.getFullYear();
  const m = now.getMonth();
  const today = now.getDate();
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  out.push({ id: 'bill-elec', amount: 2340, category: 'bills', note: 'Electricity, Adani', at: new Date(y, m, Math.min(3, today), 10, 12) });
  if (today >= 10) {
    out.push({ id: 'bill-phone', amount: 799, category: 'bills', note: 'Jio postpaid', at: new Date(y, m, 10, 9, 5) });
  }

  for (let day = 1; day <= today; day++) {
    const count = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const t = TEMPLATES[Math.floor(rand() * TEMPLATES.length)];
      const hour = 8 + Math.floor(rand() * 13);
      const at = new Date(y, m, day, hour, Math.floor(rand() * 60));
      if (at > now) continue; // nothing from later today
      out.push({
        id: `s-${day}-${i}`,
        note: t.note,
        category: t.category,
        amount: Math.round(t.amount * (0.8 + rand() * 0.5)),
        at,
      });
    }
  }
  return out;
}
