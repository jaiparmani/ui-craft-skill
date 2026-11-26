/**
 * The month as a strip of days: the signature of the home screen.
 *
 * Past days are solid bars of what you spent. Every day still to come is a dashed outline of the
 * same height: the money left in the envelope, already shared out across the days remaining. When
 * you add an expense, the outlines get shorter. When the month goes over, they disappear.
 *
 * Scrub across it with a finger: the caption follows, with a selection tick at each day.
 * VoiceOver/TalkBack: it is an "adjustable" control; swipe up/down to move between days.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { formatMoney, formatWeekdayDay } from './budget';
import { Palette, space, spring, tabular, typeScale } from './theme';

const STRIP_H = 88;

type Props = {
  spentByDay: number[]; // index 0 = day 1
  today: number; // 1-based day of month
  perDay: number; // allowance for each remaining day, today included; 0 when over
  month: Date; // any date in the month shown
  c: Palette;
};

export function MonthStrip({ spentByDay, today, perDay, month, c }: Props) {
  const n = spentByDay.length;
  const todayIdx = today - 1;
  const reduceMotion = useReducedMotion();

  const [selected, setSelected] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const widthSV = useSharedValue(0);
  const lastIdx = useSharedValue(-1);

  const max = useMemo(() => Math.max(perDay, ...spentByDay, 1) * 1.08, [perDay, spentByDay]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setWidth(w);
    widthSV.value = w;
  };

  const select = useCallback((i: number) => {
    setSelected(i);
    Haptics.selectionAsync();
  }, []);
  const release = useCallback(() => setSelected(null), []);

  // Horizontal drag scrubs; vertical movement is left to the ScrollView.
  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      if (widthSV.value === 0) return;
      const i = Math.min(n - 1, Math.max(0, Math.floor((e.x / widthSV.value) * n)));
      if (i !== lastIdx.value) {
        lastIdx.value = i;
        runOnJS(select)(i);
      }
    })
    .onEnd(() => {
      lastIdx.value = -1;
      runOnJS(release)();
    });

  // A tap pins a day until the next tap or scrub.
  const tap = Gesture.Tap().onEnd((e) => {
    if (widthSV.value === 0) return;
    const i = Math.min(n - 1, Math.max(0, Math.floor((e.x / widthSV.value) * n)));
    runOnJS(select)(i);
  });

  const gesture = Gesture.Race(pan, tap);

  const shown = selected ?? todayIdx;
  const shownDate = new Date(month.getFullYear(), month.getMonth(), shown + 1);
  const caption = captionFor(shown, todayIdx, spentByDay[shown] ?? 0, perDay, shownDate);

  const moveBy = (delta: number) => {
    const next = Math.min(n - 1, Math.max(0, shown + delta));
    setSelected(next === todayIdx ? null : next);
  };

  // Day labels under the strip: 1, today, last day. Skip an edge label that would collide with today.
  const labels = [{ i: 0, text: '1' }, { i: todayIdx, text: 'Today' }, { i: n - 1, text: String(n) }].filter(
    (l, k) => k === 1 || Math.abs(l.i - todayIdx) > 3,
  );

  return (
    <View>
      <Text style={[styles.caption, { color: c.ink }]} accessibilityLiveRegion="polite">
        <Text style={{ fontWeight: '600' }}>{caption.day}</Text>
        <Text style={{ color: c.ink2 }}>{'  '}{caption.text}</Text>
      </Text>

      <GestureDetector gesture={gesture}>
        <View
          onLayout={onLayout}
          style={[styles.strip, { borderBottomColor: c.hair }]}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Spending by day this month"
          accessibilityValue={{ text: `${caption.day}, ${caption.text}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => moveBy(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        >
          {spentByDay.map((spent, i) => (
            <DayColumn
              key={i}
              spentH={(spent / max) * STRIP_H}
              allowanceH={i >= todayIdx ? (perDay / max) * STRIP_H : 0}
              isToday={i === todayIdx}
              isFuture={i > todayIdx}
              isSelected={selected === i}
              c={c}
              reduceMotion={reduceMotion}
            />
          ))}
        </View>
      </GestureDetector>

      <View style={styles.labels}>
        {width > 0 &&
          labels.map((l) => (
            <Text
              key={l.text}
              style={[
                styles.dayLabel,
                tabular,
                {
                  color: l.i === todayIdx ? c.note : c.ink3,
                  fontWeight: l.i === todayIdx ? '600' : '400',
                  left: Math.min(width - 44, Math.max(0, ((l.i + 0.5) / n) * width - 22)),
                },
              ]}
            >
              {l.text}
            </Text>
          ))}
      </View>

      <Text style={[styles.legend, { color: c.ink3 }]}>
        {perDay > 0
          ? 'Solid is what you spent. Dashed is what you can spend each day that’s left.'
          : 'Solid is what you spent. Nothing left to share across the days ahead.'}
      </Text>
    </View>
  );
}

function captionFor(i: number, todayIdx: number, spent: number, perDay: number, date: Date) {
  if (i === todayIdx) {
    return {
      day: 'Today',
      text: perDay > 0 ? `${formatMoney(spent)} of ${formatMoney(perDay)}` : `${formatMoney(spent)} spent`,
    };
  }
  const day = formatWeekdayDay(date);
  if (i < todayIdx) return { day, text: spent > 0 ? `${formatMoney(spent)} spent` : 'Nothing spent' };
  return { day, text: perDay > 0 ? `${formatMoney(perDay)} to spend` : 'Nothing left to spend' };
}

type ColumnProps = {
  spentH: number;
  allowanceH: number;
  isToday: boolean;
  isFuture: boolean;
  isSelected: boolean;
  c: Palette;
  reduceMotion: boolean;
};

/** One day. Heights animate only when they change after mount (you added something). */
function DayColumn({ spentH, allowanceH, isToday, isFuture, isSelected, c, reduceMotion }: ColumnProps) {
  const spentSV = useSharedValue(spentH);
  const allowSV = useSharedValue(allowanceH);

  useEffect(() => {
    spentSV.value = reduceMotion ? spentH : withSpring(spentH, spring);
  }, [spentH, reduceMotion, spentSV]);
  useEffect(() => {
    allowSV.value = reduceMotion ? allowanceH : withSpring(allowanceH, spring);
  }, [allowanceH, reduceMotion, allowSV]);

  const spentStyle = useAnimatedStyle(() => ({ height: Math.max(2, spentSV.value) }));
  const allowStyle = useAnimatedStyle(() => ({ height: allowSV.value, opacity: allowSV.value > 1 ? 1 : 0 }));

  const barColor = isSelected || isToday ? c.note : c.spent;

  return (
    <View style={styles.column}>
      {allowanceH > 0 || isFuture || isToday ? (
        <Animated.View
          style={[
            styles.allowance,
            { borderColor: isSelected ? c.note : c.allowance },
            allowStyle,
          ]}
        />
      ) : null}
      {!isFuture ? (
        <Animated.View
          style={[styles.bar, { backgroundColor: barColor, opacity: isSelected || isToday ? 1 : 0.9 }, spentStyle]}
        />
      ) : (
        <View style={[styles.tick, { backgroundColor: isSelected ? c.note : c.hair }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { ...typeScale.body, ...tabular, marginBottom: space.md },
  strip: {
    height: STRIP_H,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  column: { flex: 1, height: '100%', justifyContent: 'flex-end', paddingHorizontal: 1.5 },
  bar: { width: '100%', borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  allowance: {
    position: 'absolute',
    bottom: 0,
    left: 1.5,
    right: 1.5,
    borderWidth: 1,
    borderStyle: 'dashed', // uniform width and radius: iOS only draws dashes when they are uniform
    borderRadius: 2,
  },
  tick: { width: '100%', height: 2 },
  labels: { height: 22, marginTop: space.xs },
  dayLabel: { ...typeScale.footnote, position: 'absolute', width: 44, textAlign: 'center' },
  legend: { ...typeScale.footnote, marginTop: space.sm },
});
