import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES, CATEGORY_ORDER, type CategoryKey, type Palette, money } from './theme';

type Props = {
  visible: boolean;
  palette: Palette;
  remaining: number;
  onClose: () => void;
  onAdd: (entry: { amount: number; category: CategoryKey; note: string }) => void;
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const;

export function QuickAddSheet({ visible, palette: p, remaining, onClose, onAdd }: Props) {
  const insets = useSafeAreaInsets();
  const [raw, setRaw] = useState('');
  const [category, setCategory] = useState<CategoryKey>('food');
  const [note, setNote] = useState('');
  const shake = useSharedValue(0);
  const pop = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      setRaw('');
      setNote('');
    }
  }, [visible]);

  const amount = Number.parseFloat(raw || '0');
  const canSave = amount > 0;
  const after = remaining - amount;

  const press = (k: (typeof KEYS)[number]) => {
    let next = raw;
    if (k === 'del') next = raw.slice(0, -1);
    else if (k === '.') next = raw.includes('.') ? raw : (raw || '0') + '.';
    else {
      const [, dec] = raw.split('.');
      const tooLong = raw.replace('.', '').length >= 7;
      if ((dec !== undefined && dec.length >= 2) || tooLong || (raw === '0' && k === '0')) next = raw;
      else next = raw === '0' ? k : raw + k;
    }

    if (next === raw) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      shake.value = withSequence(
        withTiming(-6, { duration: 40 }),
        withTiming(6, { duration: 40 }),
        withTiming(-3, { duration: 40 }),
        withTiming(0, { duration: 40 }),
      );
      return;
    }
    Haptics.selectionAsync();
    pop.value = withSequence(withTiming(1.04, { duration: 60 }), withSpring(1, { damping: 14, stiffness: 260 }));
    setRaw(next);
  };

  const save = () => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onAdd({ amount: Math.round(amount * 100) / 100, category, note: note.trim() });
  };

  const amountStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }, { scale: pop.value }],
  }));

  const [whole, dec] = (raw || '0').split('.');

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <View style={[styles.sheet, { backgroundColor: p.bg, paddingBottom: Math.max(insets.bottom, 16) }]}>
        {Platform.OS === 'ios' && <View style={[styles.grabber, { backgroundColor: p.inkFaint }]} />}

        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Cancel">
            <Text style={[styles.headerAction, { color: p.inkSoft }]}>Cancel</Text>
          </Pressable>
          <Text style={[styles.headerTitle, { color: p.ink }]}>New expense</Text>
          <View style={{ width: 52 }} />
        </View>

        {/* Amount */}
        <View style={styles.amountWrap}>
          <Animated.View style={[styles.amountRow, amountStyle]} accessibilityLabel={`Amount ${money(amount)}`}>
            <Text style={[styles.amountCurrency, { color: raw ? p.ink : p.inkFaint }]}>$</Text>
            <Text style={[styles.amountWhole, { color: raw ? p.ink : p.inkFaint }]}>{whole}</Text>
            {dec !== undefined && (
              <Text style={[styles.amountDec, { color: p.ink }]}>.{dec}</Text>
            )}
          </Animated.View>
          <Text style={[styles.amountHint, { color: after < 0 ? p.warn : p.inkSoft }]}>
            {canSave
              ? after < 0
                ? `${money(-after)} over this month`
                : `${money(after)} left after this`
              : `${money(remaining)} left this month`}
          </Text>
        </View>

        {/* Categories */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
        >
          {CATEGORY_ORDER.map((key) => {
            const c = CATEGORIES[key];
            const active = key === category;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  Haptics.selectionAsync();
                  setCategory(key);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  styles.chip,
                  { backgroundColor: active ? p.ink : p.surface, borderColor: active ? p.ink : p.hairline },
                ]}
              >
                <Ionicons name={c.icon} size={15} color={active ? p.bg : c.tint} />
                <Text style={[styles.chipText, { color: active ? p.bg : p.ink }]}>{c.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={[styles.noteField, { backgroundColor: p.surface, borderColor: p.hairline }]}>
          <Ionicons name="create-outline" size={16} color={p.inkFaint} />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Where? (optional)"
            placeholderTextColor={p.inkFaint}
            style={[styles.noteInput, { color: p.ink }]}
            returnKeyType="done"
            maxLength={40}
          />
        </View>

        {/* Keypad */}
        <View style={styles.pad}>
          {KEYS.map((k) => (
            <Pressable
              key={k}
              onPress={() => press(k)}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? 'Delete' : k === '.' ? 'Decimal point' : k}
              style={({ pressed }) => [styles.key, pressed && { backgroundColor: p.surfaceSunk }]}
            >
              {k === 'del' ? (
                <Ionicons name="backspace-outline" size={24} color={p.ink} />
              ) : (
                <Text style={[styles.keyText, { color: p.ink }]}>{k}</Text>
              )}
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={save}
          disabled={!canSave}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          style={({ pressed }) => [
            styles.save,
            {
              backgroundColor: canSave ? p.accent : p.surfaceSunk,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <Text style={[styles.saveText, { color: canSave ? p.accentInk : p.inkFaint }]}>
            {canSave ? `Add ${money(amount)}` : 'Enter an amount'}
          </Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, paddingHorizontal: 20 },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, marginTop: 6, opacity: 0.4 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  headerAction: { fontSize: 17, width: 52 },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  amountWrap: { alignItems: 'center', paddingTop: 28, paddingBottom: 24 },
  amountRow: { flexDirection: 'row', alignItems: 'flex-start' },
  amountCurrency: { fontSize: 32, fontWeight: '500', marginTop: 10, marginRight: 2 },
  amountWhole: { fontSize: 72, fontWeight: '600', letterSpacing: -2.5, fontVariant: ['tabular-nums'] },
  amountDec: { fontSize: 72, fontWeight: '600', letterSpacing: -2.5, fontVariant: ['tabular-nums'] },
  amountHint: { fontSize: 15, marginTop: 4, fontVariant: ['tabular-nums'] },
  chips: { gap: 8, paddingVertical: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: { fontSize: 15, fontWeight: '500' },
  noteField: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  noteInput: { flex: 1, fontSize: 16 },
  pad: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', marginTop: 12, alignContent: 'flex-end' },
  key: { width: '33.333%', height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  keyText: { fontSize: 28, fontWeight: '400', fontVariant: ['tabular-nums'] },
  save: { height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  saveText: { fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
