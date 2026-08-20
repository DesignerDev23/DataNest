import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  ViewStyle,
  TouchableOpacity,
} from 'react-native';
import { theme } from '../constants/theme';
import { Icons } from './Icons';

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Show eye toggle when secureTextEntry is true. Default: true */
  showPasswordToggle?: boolean;
};

export function Input({
  label,
  error,
  containerStyle,
  leftIcon,
  rightIcon,
  style,
  secureTextEntry,
  showPasswordToggle = true,
  ...props
}: InputProps) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPasswordField = Boolean(secureTextEntry);
  const canTogglePassword = isPasswordField && showPasswordToggle;
  const hidden = isPasswordField && !passwordVisible;

  const trailingIcon =
    rightIcon ??
    (canTogglePassword ? (
      <TouchableOpacity
        onPress={() => setPasswordVisible((v) => !v)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
      >
        {passwordVisible ? (
          <Icons.EyeOff size={20} color={theme.colors.textMuted} />
        ) : (
          <Icons.Eye size={20} color={theme.colors.textMuted} />
        )}
      </TouchableOpacity>
    ) : null);

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputWrap, error ? styles.inputError : null]}>
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            leftIcon ? styles.inputWithLeft : null,
            trailingIcon ? styles.inputWithRight : null,
            style,
          ]}
          secureTextEntry={hidden}
          {...props}
        />
        {trailingIcon ? <View style={styles.rightIcon}>{trailingIcon}</View> : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: theme.spacing.sm },
  label: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.backgroundElevated,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minHeight: 46,
  },
  inputError: { borderColor: theme.colors.error },
  input: {
    flex: 1,
    fontFamily: theme.typography.fontFamily,
    fontSize: 14,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 10,
  },
  inputWithLeft: { paddingLeft: 0 },
  inputWithRight: { paddingRight: 0 },
  leftIcon: { paddingLeft: theme.spacing.md },
  rightIcon: { paddingRight: theme.spacing.md },
  errorText: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.error,
    marginTop: theme.spacing.xs,
  },
});
