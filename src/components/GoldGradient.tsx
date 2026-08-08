import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { theme } from '../constants/theme';

type GoldGradientProps = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'horizontal' | 'vertical' | 'diagonal';
};

const VARIANTS = {
  horizontal: { start: { x: 0, y: 0.5 }, end: { x: 1, y: 0.5 } },
  vertical: { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  diagonal: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
} as const;

export function GoldGradient({ children, style, variant = 'horizontal' }: GoldGradientProps) {
  const points = VARIANTS[variant];
  return (
    <LinearGradient
      colors={[theme.colors.goldGradientStart, theme.colors.primary, theme.colors.goldGradientEnd]}
      start={points.start}
      end={points.end}
      style={[styles.base, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
