import { useColorScheme } from 'react-native';
import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IconName = ComponentProps<typeof Ionicons>['name'];

const light = {
  bg: '#F5F3EE',
  surface: '#FFFFFF',
  surfaceSunk: '#ECE9E2',
  ink: '#16150F',
  inkSoft: '#5E5B52',
  inkFaint: '#9A968B',
  hairline: 'rgba(22,21,15,0.08)',
  accent: '#1F5C4A', // deep fir green, used sparingly
  accentInk: '#FFFFFF',
  warn: '#B4441C',
  track: '#E2DED5',
  scrim: 'rgba(0,0,0,0.25)',
};

const dark: typeof light = {
  bg: '#0F0F0D',
  surface: '#1A1A17',
  surfaceSunk: '#24241F',
  ink: '#F2EFE7',
  inkSoft: '#A8A498',
  inkFaint: '#6D6A61',
  hairline: 'rgba(242,239,231,0.09)',
  accent: '#7FC8A9',
  accentInk: '#0F0F0D',
  warn: '#F08A62',
  track: '#2A2A25',
  scrim: 'rgba(0,0,0,0.5)',
};

export type Palette = typeof light;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export type CategoryKey = 'food' | 'groceries' | 'transport' | 'home' | 'fun' | 'health' | 'other';

export const CATEGORIES: Record<CategoryKey, { label: string; icon: IconName; tint: string }> = {
  food: { label: 'Eating out', icon: 'restaurant', tint: '#D9822B' },
  groceries: { label: 'Groceries', icon: 'basket', tint: '#5B8C3A' },
  transport: { label: 'Transport', icon: 'train', tint: '#3C6FB0' },
  home: { label: 'Home', icon: 'home', tint: '#8A6A4F' },
  fun: { label: 'Fun', icon: 'sparkles', tint: '#A24E8C' },
  health: { label: 'Health', icon: 'heart', tint: '#C0453A' },
  other: { label: 'Other', icon: 'ellipsis-horizontal', tint: '#6E6E66' },
};

export const CATEGORY_ORDER: CategoryKey[] = ['food', 'groceries', 'transport', 'home', 'fun', 'health', 'other'];

const currency = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Splits a formatted amount into whole and fractional parts so the cents can be styled smaller. */
export function splitMoney(value: number): { whole: string; cents: string } {
  const s = currency.format(Math.abs(value));
  const i = s.lastIndexOf('.');
  if (i === -1) return { whole: s, cents: '' };
  return { whole: s.slice(0, i), cents: s.slice(i) };
}

export function money(value: number): string {
  return currency.format(value);
}

export function moneyWhole(value: number): string {
  return currency.format(Math.round(value)).replace(/\.00$/, '');
}
