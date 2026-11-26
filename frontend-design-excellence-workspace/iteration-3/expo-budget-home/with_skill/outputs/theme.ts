/**
 * Design tokens for the home screen. A closed set: nothing in the screen uses a value from outside it.
 *
 * Material: a cash envelope and the banknotes in it. Envelope paper (warm, slightly fibrous off-white),
 * engraved banknote green for ink and the one action, a cancellation-stamp red that only appears
 * when the month goes over. Dark mode is the envelope at night: green-black paper, elevated
 * surfaces get lighter instead of getting shadows.
 */
import { Platform, useColorScheme } from 'react-native';

export type Palette = {
  paper: string; // screen background
  surface: string; // the quick-add panel (elevated)
  ink: string; // primary text
  ink2: string; // secondary text
  ink3: string; // tertiary text, captions
  hair: string; // hairline rules
  pressed: string; // pressed-state fill for rows and keys
  note: string; // banknote green: the one action, today's column, selection
  noteInk: string; // text on top of `note`
  noteSoft: string; // selected category fill
  allowance: string; // dashed outline of money still to spend
  spent: string; // past days' bars
  stamp: string; // over budget, only
  scrim: string; // backdrop behind the open panel
};

const light: Palette = {
  paper: '#F3EEE4',
  surface: '#FBF8F2',
  ink: '#1C2721',
  ink2: '#4F5A53',
  ink3: '#6F776F',
  hair: 'rgba(28, 39, 33, 0.13)',
  pressed: 'rgba(28, 39, 33, 0.06)',
  note: '#1F5A44',
  noteInk: '#F6F2E8',
  noteSoft: 'rgba(31, 90, 68, 0.10)',
  allowance: 'rgba(31, 90, 68, 0.55)',
  spent: 'rgba(28, 39, 33, 0.62)',
  stamp: '#A8352A',
  scrim: 'rgba(20, 28, 24, 0.32)',
};

const dark: Palette = {
  paper: '#111613',
  surface: '#1A211D',
  ink: '#ECE7DB',
  ink2: '#B6B4A9',
  ink3: '#8D9088',
  hair: 'rgba(236, 231, 219, 0.12)',
  pressed: 'rgba(236, 231, 219, 0.07)',
  note: '#86C3A3',
  noteInk: '#0E1712',
  noteSoft: 'rgba(134, 195, 163, 0.14)',
  allowance: 'rgba(134, 195, 163, 0.6)',
  spent: 'rgba(236, 231, 219, 0.55)',
  stamp: '#E2806F',
  scrim: 'rgba(0, 0, 0, 0.5)',
};

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

/** 4pt spacing scale. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 4, md: 12, lg: 20 } as const;

/**
 * Type. The serif is the "engraved" voice used only for money in sentences; everything else is the
 * platform's own text face so the screen still feels native. Iowan Old Style ships with iOS;
 * Android falls back to its system serif. Amounts always use tabular figures.
 */
export const font = {
  serif: Platform.select({ ios: 'Iowan Old Style', android: 'serif', default: 'serif' }),
} as const;

export const typeScale = {
  display: { fontSize: 44, lineHeight: 50, fontWeight: '500' as const },
  amountEntry: { fontSize: 34, lineHeight: 40, fontWeight: '500' as const },
  body: { fontSize: 17, lineHeight: 23, fontWeight: '400' as const },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' as const },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  key: { fontSize: 26, lineHeight: 32, fontWeight: '400' as const },
} as const;

export const tabular = { fontVariant: ['tabular-nums' as const] };

/**
 * Motion personality: "settled, physical, brief". Springs, not durations, so everything can be
 * interrupted mid-flight. One near-critically damped spring for things that move, one quick
 * timing for cross-fades.
 */
export const spring = { damping: 22, stiffness: 240, mass: 1 } as const;
export const springSnappy = { damping: 26, stiffness: 420, mass: 0.8 } as const;
export const fadeMs = 180;
