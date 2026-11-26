/**
 * Quick add: one object that is both the button and the form.
 *
 * Closed, it is a toolbar docked in the thumb zone with a single "Add expense" button. Tap it (or
 * drag it up) and the same surface rises into a keypad: no screen push, no system keyboard, so the
 * amount is the first thing you type and the "Add" button stays under your thumb. While you type,
 * the header says what the expense does to the month ("₹13,960 left after this").
 *
 * The panel follows the finger 1:1, rubber-bands past the top, and hands its release velocity to a
 * spring. Android back and a tap on the scrim close it.
 */
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';

import { CATEGORIES, CategoryId, categoryById, formatMoney } from './budget';
import { Palette, font, radius, space, spring, tabular, typeScale } from './theme';

const HEADER_H = 76; // visible when closed (plus the bottom safe area)
const CATS_H = 68;
const KEY_H = 56;
const KEY_GAP = 6;
const ACTION_H = 52 + space.md * 2;
const BODY_H = CATS_H + KEY_H * 4 + KEY_GAP * 3 + ACTION_H;
const OVERDRAG = 48; // extra panel below the screen edge, so rubber-banding never shows a gap
const MAX_DIGITS = 7;

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'] as const;

type Props = {
  c: Palette;
  bottomInset: number;
  remaining: number;
  onAdd: (amount: number, category: CategoryId) => void;
};

export const QUICK_ADD_CLOSED_HEIGHT = HEADER_H;

export function QuickAdd({ c, bottomInset, remaining, onAdd }: Props) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [digits, setDigits] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');

  const y = useSharedValue(BODY_H); // 0 = open, BODY_H = closed
  const dragStart = useSharedValue(0);

  const amount = digits ? parseInt(digits, 10) : 0;
  const after = remaining - amount;

  const moveTo = useCallback(
    (target: number, velocity = 0) => {
      'worklet';
      y.value = reduceMotion ? withTiming(target, { duration: 0 }) : withSpring(target, { ...spring, velocity });
    },
    [reduceMotion, y],
  );

  const show = useCallback(() => {
    setOpen(true);
    moveTo(0);
  }, [moveTo]);

  const hide = useCallback(() => {
    setOpen(false);
    moveTo(BODY_H);
  }, [moveTo]);

  const settled = useCallback((isOpen: boolean) => {
    setOpen(isOpen);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // it snapped into place under your finger
  }, []);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      hide();
      return true;
    });
    return () => sub.remove();
  }, [open, hide]);

  const pan = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onStart(() => {
      dragStart.value = y.value;
    })
    .onUpdate((e) => {
      const next = dragStart.value + e.translationY;
      // 1:1 inside the range, rubber band beyond it.
      y.value = next < 0 ? next * 0.25 : next > BODY_H ? BODY_H + (next - BODY_H) * 0.25 : next;
    })
    .onEnd((e) => {
      const target =
        e.velocityY < -500 ? 0 : e.velocityY > 500 ? BODY_H : y.value < BODY_H / 2 ? 0 : BODY_H;
      moveTo(target, e.velocityY);
      runOnJS(settled)(target === 0);
    });

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const progress = (v: number) => {
    'worklet';
    return interpolate(v, [0, BODY_H], [1, 0], Extrapolation.CLAMP);
  };
  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress(y.value) }));
  const closedLayer = useAnimatedStyle(() => ({ opacity: interpolate(progress(y.value), [0, 0.4], [1, 0], Extrapolation.CLAMP) }));
  const openLayer = useAnimatedStyle(() => ({ opacity: interpolate(progress(y.value), [0.3, 0.8], [0, 1], Extrapolation.CLAMP) }));

  const press = (k: (typeof KEYS)[number]) => {
    if (k === 'del') return setDigits((d) => d.slice(0, -1));
    setDigits((d) => {
      if (!d && (k === '0' || k === '00')) return d; // no leading zeros
      return (d + k).slice(0, MAX_DIGITS);
    });
  };

  const submit = () => {
    if (amount <= 0) return;
    onAdd(amount, category);
    setDigits('');
    hide();
  };

  const cat = categoryById(category);
  const consequence =
    amount === 0
      ? `${formatMoney(Math.max(remaining, 0))} left this month`
      : after >= 0
        ? `${formatMoney(after)} left after this`
        : `Puts you ${formatMoney(-after)} over`;

  const panelHeight = HEADER_H + BODY_H + bottomInset + OVERDRAG;

  return (
    <>
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrimStyle]}
        pointerEvents={open ? 'auto' : 'none'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={hide} accessibilityLabel="Close" accessibilityRole="button" />
      </Animated.View>

      <Animated.View
        style={[
          styles.panel,
          {
            height: panelHeight,
            bottom: -OVERDRAG,
            backgroundColor: c.surface,
            borderColor: c.hair,
            shadowColor: '#000',
          },
          panelStyle,
        ]}
      >
        <GestureDetector gesture={pan}>
          <View style={styles.header}>
            <View style={[styles.grabber, { backgroundColor: c.hair }]} />

            {/* Closed: the button */}
            <Animated.View style={[StyleSheet.absoluteFill, styles.headerPad, closedLayer]} pointerEvents={open ? 'none' : 'auto'}>
              <Pressable
                onPress={show}
                accessibilityRole="button"
                accessibilityLabel="Add expense"
                accessibilityHint="Opens a keypad to enter an amount"
                style={({ pressed }) => [styles.primary, { backgroundColor: c.note, opacity: pressed ? 0.85 : 1 }]}
                android_ripple={{ color: 'rgba(255,255,255,0.18)' }}
              >
                <Feather name="plus" size={20} color={c.noteInk} />
                <Text style={[styles.primaryText, { color: c.noteInk }]}>Add expense</Text>
              </Pressable>
            </Animated.View>

            {/* Open: the amount being typed */}
            <Animated.View
              style={[StyleSheet.absoluteFill, styles.headerPad, styles.entryRow, openLayer]}
              pointerEvents={open ? 'auto' : 'none'}
            >
              <Text
                style={[styles.amount, tabular, { color: amount ? c.ink : c.ink3 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.4}
                accessibilityLiveRegion="polite"
                accessibilityLabel={`Amount ${formatMoney(amount)}`}
              >
                {formatMoney(amount)}
              </Text>
              <View style={styles.entryMeta}>
                <Text style={[styles.metaCat, { color: c.ink2 }]} numberOfLines={1}>
                  {cat.label}
                </Text>
                <Text style={[styles.metaLeft, tabular, { color: after < 0 && amount ? c.stamp : c.ink3 }]} numberOfLines={1}>
                  {consequence}
                </Text>
              </View>
            </Animated.View>
          </View>
        </GestureDetector>

        <Animated.View style={openLayer} pointerEvents={open ? 'auto' : 'none'}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cats}
            style={{ height: CATS_H }}
            keyboardShouldPersistTaps="handled"
          >
            {CATEGORIES.map((ct) => {
              const on = ct.id === category;
              return (
                <Pressable
                  key={ct.id}
                  onPress={() => {
                    if (!on) Haptics.selectionAsync();
                    setCategory(ct.id);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={[
                    styles.cat,
                    { borderColor: on ? c.note : c.hair, backgroundColor: on ? c.noteSoft : 'transparent' },
                  ]}
                >
                  <Feather name={ct.icon} size={16} color={on ? c.note : c.ink2} />
                  <Text style={[styles.catText, { color: on ? c.ink : c.ink2, fontWeight: on ? '600' : '400' }]}>
                    {ct.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.keys}>
            {KEYS.map((k) => (
              <Pressable
                key={k}
                onPress={() => press(k)}
                onLongPress={k === 'del' ? () => setDigits('') : undefined}
                accessibilityRole="button"
                accessibilityLabel={k === 'del' ? 'Delete digit' : k}
                accessibilityHint={k === 'del' ? 'Hold to clear the amount' : undefined}
                android_ripple={{ color: c.pressed, borderless: false }}
                style={({ pressed }) => [styles.key, { backgroundColor: pressed ? c.pressed : 'transparent' }]}
              >
                {k === 'del' ? (
                  <Feather name="delete" size={22} color={c.ink2} />
                ) : (
                  <Text style={[styles.keyText, tabular, { color: c.ink }]} maxFontSizeMultiplier={1.3}>
                    {k}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>

          <View style={styles.action}>
            <Pressable
              onPress={submit}
              disabled={amount === 0}
              accessibilityRole="button"
              accessibilityState={{ disabled: amount === 0 }}
              style={({ pressed }) => [
                styles.primary,
                {
                  backgroundColor: amount ? c.note : c.hair,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              android_ripple={{ color: 'rgba(255,255,255,0.18)' }}
            >
              <Text style={[styles.primaryText, tabular, { color: amount ? c.noteInk : c.ink3 }]} numberOfLines={1}>
                {amount ? `Add ${formatMoney(amount)} to ${cat.label}` : 'Type an amount'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  header: { height: HEADER_H },
  headerPad: { paddingHorizontal: space.lg, paddingTop: space.md + 2, paddingBottom: space.sm },
  grabber: {
    position: 'absolute',
    top: 6,
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  primary: {
    height: 52,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    overflow: 'hidden',
  },
  primaryText: { ...typeScale.label, fontSize: 17 },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  amount: { ...typeScale.amountEntry, fontFamily: font.serif, flexShrink: 1 },
  entryMeta: { flex: 1, alignItems: 'flex-end' },
  metaCat: { ...typeScale.label },
  metaLeft: { ...typeScale.footnote },
  cats: { paddingHorizontal: space.lg, gap: space.sm, alignItems: 'center' },
  cat: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.sm + 4,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catText: { fontSize: 15, lineHeight: 20 },
  keys: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: space.md,
    rowGap: KEY_GAP,
  },
  key: {
    width: '33.333%',
    height: KEY_H,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  keyText: { ...typeScale.key },
  action: { paddingHorizontal: space.lg, paddingVertical: space.md },
});
