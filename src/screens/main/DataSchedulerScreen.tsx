import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  Modal,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { ROUTES } from '../../constants/config';
import { storage } from '../../lib/storage';
import { useToast } from '../../hooks';
import { Icons } from '../../components/Icons';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0')); // 00, 05, 10, ... 55

function TimePickerModal({
  visible,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  value: string;
  onSelect: (time: string) => void;
  onClose: () => void;
}) {
  const [h, m] = value.split(':').map((x) => parseInt(x, 10) || 0);
  const [hour, setHour] = useState(h);
  const [minute, setMinute] = useState(Math.min(55, Math.floor(m / 5) * 5));
  useEffect(() => {
    if (visible) {
      const [hh, mm] = value.split(':').map((x) => parseInt(x, 10) || 0);
      setHour(hh);
      setMinute(Math.min(55, Math.floor(mm / 5) * 5));
    }
  }, [visible, value]);
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeStr = `${pad(hour)}:${pad(minute)}`;

  const handleDone = () => {
    onSelect(timeStr);
    onClose();
  };

  if (!visible) return null;
  return (
    <Modal transparent visible={visible} animationType="slide">
      <TouchableOpacity style={pickerStyles.backdrop} activeOpacity={1} onPress={onClose}>
        <View style={pickerStyles.box} onStartShouldSetResponder={() => true}>
          <View style={pickerStyles.header}>
            <Text style={pickerStyles.title}>Pick time</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Icons.Close size={24} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
          <View style={pickerStyles.row}>
            <View style={pickerStyles.column}>
              <Text style={pickerStyles.columnLabel}>Hour</Text>
              <ScrollView style={pickerStyles.scroll} showsVerticalScrollIndicator={false}>
                {HOURS.map((hh) => {
                  const n = parseInt(hh, 10);
                  const active = hour === n;
                  return (
                    <TouchableOpacity
                      key={hh}
                      onPress={() => setHour(n)}
                      style={[pickerStyles.option, active && pickerStyles.optionActive]}
                    >
                      <Text style={[pickerStyles.optionText, active && pickerStyles.optionTextActive]}>{hh}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
            <View style={pickerStyles.column}>
              <Text style={pickerStyles.columnLabel}>Min</Text>
              <ScrollView style={pickerStyles.scroll} showsVerticalScrollIndicator={false}>
                {MINUTES.map((mm) => {
                  const n = parseInt(mm, 10);
                  const active = minute === n;
                  return (
                    <TouchableOpacity
                      key={mm}
                      onPress={() => setMinute(n)}
                      style={[pickerStyles.option, active && pickerStyles.optionActive]}
                    >
                      <Text style={[pickerStyles.optionText, active && pickerStyles.optionTextActive]}>{mm}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>
          <Button title="Done" onPress={handleDone} style={pickerStyles.doneBtn} />
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const pickerStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  box: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl + 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  title: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 18,
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.lg,
  },
  column: { flex: 1 },
  columnLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  scroll: { maxHeight: 200 },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius.md,
    marginBottom: 4,
  },
  optionActive: {
    backgroundColor: theme.colors.primary,
  },
  optionText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 16,
    color: theme.colors.text,
  },
  optionTextActive: {
    color: theme.colors.white,
  },
  doneBtn: { marginTop: theme.spacing.lg },
});

type ScheduledItem = {
  id: string;
  network: string;
  planName: string;
  planAmount: number;
  planId?: string;
  phone: string;
  day: string;
  time: string;
  lastRunAt?: string;
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function DataSchedulerScreen({
  route,
  navigation,
}: {
  route: { params?: { network?: string; plan?: { id?: string; name?: string; amount?: number }; phone?: string } };
  navigation: { goBack: () => void; navigate: (name: string) => void };
}) {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const params = route.params || {};
  const [phone, setPhone] = useState(params.phone || '');
  const [selectedDay, setSelectedDay] = useState(DAYS[0]);
  const [time, setTime] = useState('08:00');
  const [showTimePicker, setShowTimePicker] = useState(false);
  const toast = useToast();
  const planName = params.plan?.name || '1GB';
  const planAmount = params.plan?.amount ?? 1200;
  const network = params.network || 'MTN';

  const handleSave = async () => {
    if (!phone.trim()) {
      toast.show('Enter phone number', 'error');
      return;
    }
    const raw = await storage.getScheduledPurchases();
    let list: ScheduledItem[] = [];
    try {
      list = JSON.parse(raw);
    } catch {
      list = [];
    }
    const newItem: ScheduledItem = {
      id: Date.now().toString(),
      network,
      planName,
      planAmount,
      planId: params.plan?.id ?? '1',
      phone: phone.trim(),
      day: selectedDay,
      time,
    };
    list.push(newItem);
    await storage.setScheduledPurchases(JSON.stringify(list));
    toast.show('Schedule saved! View in Scheduled list.', 'success');
    navigation.navigate(ROUTES.SCHEDULED_LIST);
  };

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Schedule data"
          subtitle={`${planName} · ${network} · every ${selectedDay} at ${time}`}
        />

        {/* Plan summary card */}
        <View style={styles.planCard}>
          <View style={styles.planIconWrap}>
            <Icons.Cellular size={24} color={theme.colors.primary} />
          </View>
          <View style={styles.planInfo}>
            <Text style={styles.planName}>{network} — {planName}</Text>
            <Text style={styles.planAmount}>₦{planAmount.toLocaleString('en-NG')}</Text>
          </View>
        </View>

        {/* Phone */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Recipient</Text>
          <View style={styles.inputCard}>
            <Input
              label="Phone number"
              placeholder="08012345678"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        {/* Repeat on */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Repeat on</Text>
          <View style={styles.daysCard}>
            <View style={styles.daysWrap}>
              {DAYS.map((day) => (
                <TouchableOpacity
                  key={day}
                  onPress={() => setSelectedDay(day)}
                  style={[styles.dayChip, selectedDay === day && styles.dayChipActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dayText, selectedDay === day && styles.dayTextActive]}>
                    {day.slice(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Time */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Time</Text>
          <TouchableOpacity
            style={styles.inputCard}
            onPress={() => setShowTimePicker(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.timeFieldLabel}>Time</Text>
            <View style={styles.timeFieldRow}>
              <Text style={styles.timeFieldValue}>{time}</Text>
              <Icons.Time size={22} color={theme.colors.textMuted} />
            </View>
            <Text style={styles.timeHint}>Tap to pick time</Text>
          </TouchableOpacity>
          <TimePickerModal
            visible={showTimePicker}
            value={time}
            onSelect={setTime}
            onClose={() => setShowTimePicker(false)}
          />
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Button title="Save schedule" onPress={handleSave} style={styles.saveBtn} />
          <TouchableOpacity
            style={styles.viewListBtn}
            onPress={() => navigation.navigate(ROUTES.SCHEDULED_LIST)}
            activeOpacity={0.8}
          >
            <Icons.List size={20} color={theme.colors.primary} />
            <Text style={styles.viewListText}>View scheduled list</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomPad} />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    paddingTop: 0,
    paddingBottom: theme.spacing.xxl,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  planIconWrap: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.md,
    backgroundColor: 'rgba(18,183,106,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 16,
    color: theme.colors.text,
  },
  planAmount: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.primary,
    marginTop: 2,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionLabel: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  inputCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
  },
  daysCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
  },
  daysWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  dayChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  dayChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  dayText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
  },
  dayTextActive: {
    color: theme.colors.white,
  },
  timeFieldLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 4,
  },
  timeFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeFieldValue: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 18,
    color: theme.colors.text,
  },
  timeHint: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: theme.spacing.xs,
  },
  actions: {
    marginTop: theme.spacing.md,
  },
  saveBtn: {
    marginBottom: theme.spacing.sm,
  },
  viewListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
  },
  viewListText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.primary,
  },
  bottomPad: {
    height: theme.spacing.lg,
  },
});
