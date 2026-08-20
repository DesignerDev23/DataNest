import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../constants/theme';
import { evaluatePassword, type PasswordStrength } from '../lib/passwordStrength';

type PasswordStrengthIndicatorProps = {
  password: string;
};

export function PasswordStrengthIndicator({ password }: PasswordStrengthIndicatorProps) {
  if (!password) return null;

  const strength = evaluatePassword(password);
  const barColor =
    strength.label === 'Strong'
      ? theme.colors.success
      : strength.label === 'Good'
        ? theme.colors.primary
        : strength.label === 'Fair'
          ? theme.colors.warning
          : theme.colors.error;

  return (
    <View style={styles.wrap}>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.max(strength.score * 100, 8)}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={[styles.label, { color: barColor }]}>{strength.label}</Text>
      <View style={styles.requirements}>
        {strength.requirements.map((req) => (
          <View key={req.id} style={styles.reqRow}>
            <Text style={[styles.reqDot, req.met && styles.reqDotMet]}>{req.met ? '✓' : '○'}</Text>
            <Text style={[styles.reqText, req.met && styles.reqTextMet]}>{req.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function isPasswordValid(password: string): boolean {
  return evaluatePassword(password).isValid;
}

export { evaluatePassword, type PasswordStrength };

const styles = StyleSheet.create({
  wrap: { marginTop: -4, marginBottom: theme.spacing.sm },
  barTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: 6,
  },
  barFill: { height: '100%', borderRadius: 2 },
  label: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 11,
    marginBottom: 8,
  },
  requirements: { gap: 4 },
  reqRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reqDot: {
    width: 14,
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 10,
    color: theme.colors.textMuted,
  },
  reqDotMet: { color: theme.colors.success },
  reqText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  reqTextMet: { color: theme.colors.textSecondary },
});
