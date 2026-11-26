import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { CATEGORIES, type CategoryKey, type Palette, money, moneyWhole, splitMoney, usePalette } from './theme';
import { QuickAddSheet } from './QuickAddSheet';

/* ------------------------------------------------------------------ */
/* Data (replace with your store / API)                                */
/* ------------------------------------------------------------------ */

type Transaction = {
  id: string;
  merchant: string;
  category: CategoryKey;
  amount: number;
  date: Date;
};

const MONTHLY_BUDGET = 2400;

function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3_600_000);
}

const SEED: Transaction[] = [
  { id: 't1', merchant: 'Blue Bottle', category: 'food', amount: 6.5, date: hoursAgo(1.5) },
  { id: 't2', merchant: 'Trader Joe’s', category: 'groceries', amount: 54.18, date: hoursAgo(5) },
  { id: 't3', merchant: 'Lyft', category: 'transport', amount: 18.4, date: hoursAgo(27) },
  { id: 't4', merchant: 'Pharmacy', category: 'health', amount: 12.99, date: hoursAgo(30) },
  { id: 't5', merchant: 'Alamo Drafthouse', category: 'fun', amount: 31.0, date: hoursAgo(52) },
  { id: 't6', merchant: 'Hardware store', category: 'home', amount: 42.75, date: hoursAgo(75) },
];

const SPENT_BEFORE_RECENT = 1512.3; // everything this month older than the seed list

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function monthInfo(now = new Date()) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const day = now.getDate();
  return {
    name: now.toLocaleDateString(undefined, { month: 'long' }),
    daysInMonth,
    daysLeft: daysInMonth - day + 1, // including today
    elapsed: (day - 1 + now.getHours() / 24) / daysInMonth,
  };
}

function dayLabel(d: Date) {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

function timeLabel(d: Date) {
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function groupByDay(list: Transaction[]) {
  const groups: { label: string; total: number; items: Transaction[] }[] = [];
  for (const t of list) {
    const label = dayLabel(t.date);
    let g = groups.find((x) => x.label === label);
    if (!g) groups.push((g = { label, total: 0, items: [] }));
    g.items.push(t);
    g.total += t.amount;
  }
  return groups;
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function HomeScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>(SEED);
  const [sheetOpen, setSheetOpen] = useState(false);

  const month = monthInfo();
  const spent = SPENT_BEFORE_RECENT + transactions.reduce((s, t) => s + t.amount, 0);
  const remaining = MONTHLY_BUDGET - spent;
  const perDay = Math.max(remaining, 0) / month.daysLeft;
  const spentRatio = Math.min(spent / MONTHLY_BUDGET, 1);
  const paceDelta = month.elapsed * MONTHLY_BUDGET - spent; // + means under pace
  const groups = useMemo(() => groupByDay(transactions.slice(0, 8)), [transactions]);

  const addExpense = ({ amount, category, note }: { amount: number; category: CategoryKey; note: string }) => {
    setTransactions((prev) => [
      { id: String(Date.now()), merchant: note || CATEGORIES[category].label, category, amount, date: new Date() },
      ...prev,
    ]);
    setSheetOpen(false);
  };

  const removeExpense = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <View style={[styles.root, { backgroundColor: p.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="auto" />

      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <Text style={[styles.monthName, { color: p.ink }]}>{month.name}</Text>
          <Pressable
            onPress={() => router.push('/settings')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Budget settings"
            style={({ pressed }) => [styles.iconButton, { backgroundColor: p.surfaceSunk, opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name="options-outline" size={18} color={p.ink} />
          </Pressable>
        </View>

        {/* Remaining budget */}
        <View style={styles.hero}>
          <Text style={[styles.eyebrow, { color: p.inkSoft }]}>
            {remaining >= 0 ? 'Left to spend' : 'Over budget by'}
          </Text>
          <HeroAmount value={remaining} palette={p} />
          <Text style={[styles.heroSub, { color: p.inkSoft }]}>
            {remaining > 0 ? (
              <>
                About <Text style={{ color: p.ink, fontWeight: '600' }}>{moneyWhole(perDay)} a day</Text> for the{' '}
                {month.daysLeft === 1 ? 'last day' : `next ${month.daysLeft} days`}
              </>
            ) : (
              'Time to slow down until next month'
            )}
          </Text>

          <PaceBar ratio={spentRatio} pace={month.elapsed} palette={p} over={remaining < 0} />

          <View style={styles.paceLegend}>
            <Text style={[styles.legendText, { color: p.inkFaint }]}>
              {moneyWhole(spent)} of {moneyWhole(MONTHLY_BUDGET)}
            </Text>
            <Text style={[styles.legendText, { color: paceDelta >= 0 ? p.accent : p.warn, fontWeight: '600' }]}>
              {paceDelta >= 0 ? `${moneyWhole(paceDelta)} under pace` : `${moneyWhole(-paceDelta)} over pace`}
            </Text>
          </View>
        </View>

        {/* Recent */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: p.ink }]}>Recent</Text>
          <Pressable onPress={() => router.push('/transactions')} hitSlop={10} accessibilityRole="link">
            <Text style={[styles.sectionLink, { color: p.accent }]}>See all</Text>
          </Pressable>
        </View>

        {groups.length === 0 ? (
          <Text style={[styles.empty, { color: p.inkFaint }]}>Nothing yet this month. Nice.</Text>
        ) : (
          groups.map((g) => (
            <Animated.View key={g.label} layout={LinearTransition.springify().damping(18)} style={styles.group}>
              <View style={styles.dayRow}>
                <Text style={[styles.dayLabel, { color: p.inkSoft }]}>{g.label}</Text>
                <Text style={[styles.dayTotal, { color: p.inkFaint }]}>{money(g.total)}</Text>
              </View>
              <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.hairline }]}>
                {g.items.map((t, i) => (
                  <TransactionRow
                    key={t.id}
                    tx={t}
                    palette={p}
                    divider={i > 0}
                    onLongPress={() => removeExpense(t.id)}
                  />
                ))}
              </View>
            </Animated.View>
          ))
        )}
        <Text style={[styles.hint, { color: p.inkFaint }]}>Long-press an expense to remove it</Text>
      </ScrollView>

      {/* Quick add */}
      <View pointerEvents="box-none" style={[styles.dock, { paddingBottom: insets.bottom + 12 }]}>
        <AddButton palette={p} onPress={() => setSheetOpen(true)} />
      </View>

      <QuickAddSheet
        visible={sheetOpen}
        palette={p}
        remaining={remaining}
        onClose={() => setSheetOpen(false)}
        onAdd={addExpense}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function HeroAmount({ value, palette: p }: { value: number; palette: Palette }) {
  const { whole, cents } = splitMoney(value);
  return (
    // Re-keying on the value gives a soft cross-fade whenever an expense lands.
    <Animated.View
      key={whole + cents}
      entering={FadeIn.duration(260)}
      style={styles.heroRow}
      accessible
      accessibilityLabel={`${value < 0 ? 'Over budget by' : 'Remaining'} ${money(Math.abs(value))}`}
    >
      <Text style={[styles.heroWhole, { color: value < 0 ? p.warn : p.ink }]}>{whole}</Text>
      <Text style={[styles.heroCents, { color: p.inkFaint }]}>{cents}</Text>
    </Animated.View>
  );
}

function PaceBar({ ratio, pace, over, palette: p }: { ratio: number; pace: number; over: boolean; palette: Palette }) {
  return (
    <View style={styles.paceWrap}>
      <View style={[styles.paceTrack, { backgroundColor: p.track }]}>
        <Animated.View
          layout={LinearTransition.springify().damping(20)}
          style={[styles.paceFill, { width: `${ratio * 100}%`, backgroundColor: over ? p.warn : p.ink }]}
        />
      </View>
      {/* Where you'd be if spending were perfectly even */}
      <View style={[styles.paceTick, { left: `${pace * 100}%`, backgroundColor: p.accent }]} />
    </View>
  );
}

function TransactionRow({
  tx,
  palette: p,
  divider,
  onLongPress,
}: {
  tx: Transaction;
  palette: Palette;
  divider: boolean;
  onLongPress: () => void;
}) {
  const c = CATEGORIES[tx.category];
  const { whole, cents } = splitMoney(tx.amount);
  return (
    <Animated.View entering={FadeInDown.springify().damping(16)} exiting={FadeOut.duration(180)} layout={LinearTransition}>
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={450}
        accessibilityHint="Long-press to remove"
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: p.surfaceSunk }]}
      >
        {divider && <View style={[styles.divider, { backgroundColor: p.hairline }]} />}
        <View style={[styles.glyph, { backgroundColor: c.tint + '1F' }]}>
          <Ionicons name={c.icon} size={17} color={c.tint} />
        </View>
        <View style={styles.rowText}>
          <Text numberOfLines={1} style={[styles.merchant, { color: p.ink }]}>
            {tx.merchant}
          </Text>
          <Text style={[styles.meta, { color: p.inkFaint }]}>
            {c.label} · {timeLabel(tx.date)}
          </Text>
        </View>
        <Text style={[styles.amount, { color: p.ink }]}>
          −{whole}
          <Text style={{ color: p.inkFaint }}>{cents}</Text>
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function AddButton({ palette: p, onPress }: { palette: Palette; onPress: () => void }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[styles.addShadow, style]}>
      <Pressable
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 15, stiffness: 400 });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
        onPressOut={() => (scale.value = withSpring(1, { damping: 12, stiffness: 300 }))}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        style={styles.addPress}
      >
        <View style={[StyleSheet.absoluteFill, { backgroundColor: p.ink }]} />
        <Ionicons name="add" size={22} color={p.bg} />
        <Text style={[styles.addText, { color: p.bg }]}>Add expense</Text>
      </Pressable>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 44,
  },
  monthName: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
  iconButton: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },

  hero: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 36 },
  eyebrow: { fontSize: 15, fontWeight: '500' },
  heroRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 2 },
  heroWhole: { fontSize: 64, fontWeight: '700', letterSpacing: -2.6, fontVariant: ['tabular-nums'], lineHeight: 72 },
  heroCents: { fontSize: 28, fontWeight: '600', letterSpacing: -0.8, marginBottom: 10, fontVariant: ['tabular-nums'] },
  heroSub: { fontSize: 16, lineHeight: 22, marginTop: 6, fontVariant: ['tabular-nums'] },

  paceWrap: { marginTop: 24, height: 14, justifyContent: 'center' },
  paceTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  paceFill: { height: 6, borderRadius: 3 },
  paceTick: { position: 'absolute', width: 2, height: 14, borderRadius: 1, marginLeft: -1 },
  paceLegend: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  legendText: { fontSize: 13, fontVariant: ['tabular-nums'] },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  sectionLink: { fontSize: 15, fontWeight: '500' },

  group: { paddingHorizontal: 16, marginTop: 12 },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 6 },
  dayLabel: { fontSize: 13, fontWeight: '600' },
  dayTotal: { fontSize: 13, fontVariant: ['tabular-nums'] },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 12 },
  divider: { position: 'absolute', top: 0, left: 62, right: 0, height: StyleSheet.hairlineWidth },
  glyph: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1 },
  merchant: { fontSize: 16, fontWeight: '500', letterSpacing: -0.2 },
  meta: { fontSize: 13, marginTop: 2 },
  amount: { fontSize: 16, fontWeight: '500', fontVariant: ['tabular-nums'] },

  empty: { paddingHorizontal: 20, paddingVertical: 24, fontSize: 15 },
  hint: { textAlign: 'center', fontSize: 12, marginTop: 20 },

  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  addShadow: {
    borderRadius: 28,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  addPress: {
    height: 56,
    paddingHorizontal: 24,
    borderRadius: 28,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addText: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
});
