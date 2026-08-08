import React from 'react';
import { Image, View, StyleSheet, ViewStyle, ImageStyle } from 'react-native';
import { ASSETS, APP_NAME } from '../constants/config';
import { theme } from '../constants/theme';

type BrandLogoProps = {
  size?: number;
  showGlow?: boolean;
  style?: ViewStyle;
  imageStyle?: ImageStyle;
};

export function BrandLogo({ size = 48, showGlow = false, style, imageStyle }: BrandLogoProps) {
  return (
    <View style={[styles.wrap, showGlow && styles.glow, { width: size, height: size }, style]}>
      <Image
        source={ASSETS.icon}
        style={[styles.image, { width: size, height: size, borderRadius: size * 0.22 }, imageStyle]}
        resizeMode="contain"
        accessibilityLabel={`${APP_NAME} logo`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 14,
    elevation: 10,
  },
  image: {
    backgroundColor: 'transparent',
  },
});
