/**
 * Home screen for the budgeting app (Expo, expo-router, TypeScript).
 *
 * BRIEF
 *  Who & job      Someone checking, several times a day, "can I still afford this?" and logging a
 *                 spend in the few seconds after paying.
 *  Primary action Add expense, docked in the thumb zone.
 *  Density        Compact app. Mode: Product UI, native skeleton with a branded skin.
 *
 * TEMPLATE REFUSED
 *  "Good morning 👋" + avatar, a gradient balance card with a sparkline and a donut, a 2×2 grid of
 *  pastel shortcut tiles, "Recent activity" rows with letter avatars, a floating pill tab bar with
 *  a centre "+" FAB.
 *
 * MATERIAL  A cash envelope (the envelope method), banknote engraving, a wall calendar's row of
 *           days. Governing metaphor: the envelope. What's left is money you can still hand out,
 *           and the screen hands it out across the days that remain.
 *
 * DEPARTURES
 *  Structure  No cards. The remaining budget is a sentence, then the month as a strip of days,
 *             then the spending as a plain day-grouped list. The add button is the bottom toolbar
 *             and grows into its own keypad in place (no FAB, no pushed form, no system keyboard).
 *  Type       The platform's text face for everything, plus Iowan Old Style (iOS) only for money
 *             in sentences, so amounts read like they were engraved, not like a KPI tile.
 *  Color      Envelope paper + banknote green; stamp red appears only when the month goes over.
 *
 * ONLY-HERE IDEA  The days ahead are drawn as dashed outlines of today's daily allowance. Add an
 *                 expense and every remaining day visibly gets a little shorter.
 *
 * MOTION BUDGET (each has a user cause; nothing animates on launch)
 *  1. Scrub the strip: caption follows the finger, selection haptic at each day.
 *  2. Open quick add: the toolbar rises into the keypad; drag follows the finger 1:1, spring on
 *     release, light haptic when it settles.
 *  3. Add an expense: the new row drops into Today and pushes the list down; today's bar grows and
 *     the future outlines shrink on a spring; the remaining figure cross-fades to its new value;
 *     success haptic (warning haptic if this expense takes the month over).
 *  Reduce Motion: positions jump instead of springing, cross-fades stay, haptics stay.
 */
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  LinearTransition,
  useReducedMotion,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';

import {
  CategoryId,
  DayGroup,
  MONTHLY_BUDGET,
  Transaction,
  categoryById,
  dayLabel,
  daysInMonth,
  formatMoney,
  formatMonth,
  formatTime,
  groupByDay,
  sameMonth,
  sampleTransactions,
} from './budget';
import { MonthStrip } from './MonthStrip';
import { QUICK_ADD_CLOSED_HEIGHT, QuickAdd } from './QuickAdd';
import { Palette, font, space, spring, tabular, typeScale, usePalette, fadeMs } from './theme';

const RECENT_DAYS = 7;

export default function HomeScreen() {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  // Replace with your store / query. `now` is fixed per mount; a real app would refresh it on focus.
  const [now] = useState(() => new Date());
  const [transactions, setTransactions] = useState<Transaction[]>(() => sampleTransactions(now));
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const month = useMemo(() => {
    const n = daysInMonth(now);
    const today = now.getDate();
    const mine = transactions.filter((t) => sameMonth(t.at, now));
    const spent = mine.reduce((s, t) => s + t.amount, 0);
    const remaining = MONTHLY_BUDGET - spent;
    const daysLeft = n - today + 1; // today counts
    const perDay = remaining > 0 ? Math.floor(remaining / daysLeft) : 0;
    const spentByDay = Array.from({ length: n }, () => 0);
    for (const t of mine) spentByDay[t.at.getDate() - 1] += t.amount;
    const cutoff = new Date(now.getFullYear(), now.getMonth(), today - (RECENT_DAYS - 1));
    const recent = groupByDay(mine.filter((t) => t.at >= cutoff));
    return { n, today, mine, spent, remaining, daysLeft, perDay, spentByDay, recent, name: formatMonth(now) };
  }, [transactions, now]);

  const addExpense = useCallback(
    (amount: number, category: CategoryId) => {
      const tx: Transaction = {
        id: `t-${Date.now()}`,
        amount,
        category,
        note: categoryById(category).label,
        at: new Date(),
      };
      const wentOver = month.remaining >= 0 && month.remaining - amount < 0;
      setTransactions((prev) => [tx, ...prev]);
      setJustAddedId(tx.id);
      Haptics.notificationAsync(
        wentOver ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success,
      );
    },
    [month.remaining],
  );

  const over = month.remaining < 0;
  const closedBar = QUICK_ADD_CLOSED_HEIGHT + insets.bottom;

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: c.paper }]}>
      <Stack.Screen
        options={{
          title: month.name,
          headerLargeTitle: true,
          headerShadowVisible: false,
          headerLargeTitleShadowVisible: false,
          headerStyle: { backgroundColor: c.paper },
          headerTintColor: c.ink,
          headerTitleStyle: { color: c.ink },
          headerLargeTitleStyle: { color: c.ink },
        }}
      />
      <StatusBar style="auto" />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: closedBar + space.xl }}
        style={{ backgroundColor: c.paper }}
      >
        {/* What's left, as a sentence */}
        <View style={styles.summary} accessible accessibilityRole="summary">
          <Animated.Text
            // Re-keyed when the figure changes, so it cross-fades only after you add something.
            key={month.remaining}
            entering={justAddedId ? FadeIn.duration(fadeMs * 1.5) : undefined}
            style={[styles.remaining, tabular, { color: over ? c.stamp : c.ink }]}
            maxFontSizeMultiplier={1.6}
          >
            {formatMoney(Math.abs(month.remaining))} {over ? 'over' : 'left'}
          </Animated.Text>
          <Text style={[styles.sentence, tabular, { color: c.ink2 }]}>
            {summarySentence(month, over)}
          </Text>
        </View>

        {/* The month, day by day */}
        <View style={styles.section}>
          <MonthStrip
            spentByDay={month.spentByDay}
            today={month.today}
            perDay={month.perDay}
            month={now}
            c={c}
          />
        </View>

        {/* Spending, grouped by day */}
        <View style={styles.listHead}>
          <Text style={[styles.sectionTitle, { color: c.ink }]} accessibilityRole="header">
            Spent this week
          </Text>
          <Text style={[styles.sectionMeta, tabular, { color: c.ink3 }]}>
            {formatMoney(month.spent)} this month
          </Text>
        </View>

        {month.recent.length === 0 ? (
          <EmptyRecent c={c} hasAny={month.mine.length > 0} />
        ) : (
          month.recent.map((g) => (
            <DayBlock
              key={g.key}
              group={g}
              now={now}
              c={c}
              justAddedId={justAddedId}
              reduceMotion={reduceMotion}
            />
          ))
        )}
      </ScrollView>

      <QuickAdd c={c} bottomInset={insets.bottom} remaining={month.remaining} onAdd={addExpense} />
    </GestureHandlerRootView>
  );
}

function summarySentence(
  m: { remaining: number; daysLeft: number; perDay: number; name: string },
  over: boolean,
): string {
  const budget = formatMoney(MONTHLY_BUDGET);
  if (over) {
    return m.daysLeft === 1
      ? `over your ${budget} ${m.name} budget, on its last day.`
      : `over your ${budget} ${m.name} budget, with ${m.daysLeft} days to go.`;
  }
  if (m.daysLeft === 1) return `of your ${budget} ${m.name} budget. Today is the last day.`;
  return `of your ${budget} ${m.name} budget. About ${formatMoney(m.perDay)} a day for the ${m.daysLeft} days left, today included.`;
}

// ---------- list ----------

/** New row: drops in from just above and settles. Only ever used for the row you just added. */
const dropIn = () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ translateY: -10 }, { scale: 0.98 }] },
    animations: {
      opacity: withTiming(1, { duration: fadeMs }),
      transform: [{ translateY: withSpring(0, spring) }, { scale: withSpring(1, spring) }],
    },
  };
};

const listLayout = LinearTransition.springify().damping(spring.damping).stiffness(spring.stiffness);

function DayBlock({
  group,
  now,
  c,
  justAddedId,
  reduceMotion,
}: {
  group: DayGroup;
  now: Date;
  c: Palette;
  justAddedId: string | null;
  reduceMotion: boolean;
}) {
  const isNewGroup = group.items.length === 1 && group.items[0].id === justAddedId;
  return (
    <Animated.View
      layout={reduceMotion ? undefined : listLayout}
      entering={isNewGroup ? FadeIn.duration(fadeMs) : undefined}
      style={styles.day}
    >
      <View style={[styles.dayHead, { borderBottomColor: c.hair }]} accessibilityRole="header">
        <Text style={[styles.dayName, { color: c.ink2 }]}>{dayLabel(group.date, now)}</Text>
        <Text style={[styles.dayTotal, tabular, { color: c.ink3 }]}>{formatMoney(group.total)}</Text>
      </View>
      {group.items.map((tx, i) => (
        <Animated.View
          key={tx.id}
          layout={reduceMotion ? undefined : listLayout}
          entering={tx.id === justAddedId ? (reduceMotion ? FadeIn.duration(fadeMs) : dropIn) : undefined}
        >
          <Row tx={tx} c={c} last={i === group.items.length - 1} />
        </Animated.View>
      ))}
    </Animated.View>
  );
}

function Row({ tx, c, last }: { tx: Transaction; c: Palette; last: boolean }) {
  const cat = categoryById(tx.category);
  return (
    <Pressable
      // Wire to your detail route, e.g. router.push({ pathname: '/expense/[id]', params: { id: tx.id } })
      accessibilityRole="button"
      accessibilityLabel={`${tx.note}, ${cat.label}, ${formatMoney(tx.amount)}, ${formatTime(tx.at)}`}
      android_ripple={{ color: c.pressed }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: c.pressed }]}
    >
      <Feather name={cat.icon} size={20} color={c.ink3} style={styles.rowIcon} />
      <View
        style={[
          styles.rowBody,
          !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.hair },
        ]}
      >
        <View style={styles.rowText}>
          <Text style={[styles.rowNote, { color: c.ink }]} numberOfLines={2}>
            {tx.note}
          </Text>
          <Text style={[styles.rowMeta, { color: c.ink3 }]}>
            {tx.note === cat.label ? formatTime(tx.at) : `${cat.label} · ${formatTime(tx.at)}`}
          </Text>
        </View>
        <Text style={[styles.rowAmount, tabular, { color: c.ink }]}>{formatMoney(tx.amount)}</Text>
      </View>
    </Pressable>
  );
}

function EmptyRecent({ c, hasAny }: { c: Palette; hasAny: boolean }) {
  return (
    <View style={styles.empty}>
      <Text style={[styles.rowNote, { color: c.ink }]}>
        {hasAny ? 'Nothing spent in the last 7 days.' : 'Nothing spent yet this month.'}
      </Text>
      <Text style={[styles.rowMeta, { color: c.ink3, marginTop: space.xs }]}>
        Add an expense below and it shows up here, and the days ahead adjust.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  summary: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xl },
  remaining: { ...typeScale.display, fontFamily: font.serif },
  sentence: { ...typeScale.body, marginTop: space.xs, maxWidth: 360 },
  section: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  listHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingBottom: space.sm,
    gap: space.md,
    flexWrap: 'wrap',
  },
  sectionTitle: { ...typeScale.label, fontSize: 20, lineHeight: 25 },
  sectionMeta: { ...typeScale.footnote },
  day: { marginTop: space.lg },
  dayHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingBottom: space.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dayName: { ...typeScale.footnote, fontWeight: '600' },
  dayTotal: { ...typeScale.footnote },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg },
  rowIcon: { width: 24, marginRight: space.md },
  rowBody: {
    flex: 1,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.sm + 2,
    paddingRight: space.lg,
    gap: space.md,
  },
  rowText: { flex: 1 },
  rowNote: { ...typeScale.body },
  rowMeta: { ...typeScale.footnote, marginTop: 2 },
  rowAmount: { ...typeScale.body },
  empty: { paddingHorizontal: space.lg, paddingVertical: space.xl },
});
