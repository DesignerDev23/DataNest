export const theme = {
  colors: {
    primary: '#12B76A',
    primaryDark: '#067647',
    background: '#F6FFF9',
    surface: '#FFFFFF',
    text: '#101828',
    textSecondary: '#667085',
    textMuted: '#98A2B3',
    border: '#E4E7EC',
    error: '#F04438',
    success: '#12B76A',
    warning: '#F79009',
    white: '#FFFFFF',
    black: '#000000',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  typography: {
    fontFamily: 'Outfit_400Regular',
    fontFamilyMedium: 'Outfit_500Medium',
    fontFamilySemiBold: 'Outfit_600SemiBold',
    fontFamilyBold: 'Outfit_700Bold',
  },
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 16,
      elevation: 8,
    },
  },
} as const;

export type Theme = typeof theme;
