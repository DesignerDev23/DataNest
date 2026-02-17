import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../constants/theme';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
};

function ScreenHeaderComponent({ title, subtitle }: ScreenHeaderProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export const ScreenHeader = ScreenHeaderComponent;
export default ScreenHeaderComponent;

const styles = StyleSheet.create({
  wrap: {
    paddingTop: 0,
    paddingBottom: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  title: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.text,
  },
  subtitle: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
});
