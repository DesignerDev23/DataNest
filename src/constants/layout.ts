import { theme } from './theme';

export const TAB_BAR_PADDING_BOTTOM = 100;

export function getScreenPadding(width: number) {
  return width > 400 ? theme.spacing.lg : theme.spacing.md;
}

/** Compact header: use with ScreenHeader component or these styles for minimal top space */
export const screenHeaderTitle = {
  fontFamily: theme.typography.fontFamilyBold,
  fontSize: 18,
  color: theme.colors.text,
} as const;

export const screenHeaderSubtitle = {
  fontFamily: theme.typography.fontFamily,
  fontSize: 12,
  color: theme.colors.textSecondary,
  marginTop: 2,
} as const;

/** Minimal vertical space for screen content below nav header */
export const SCREEN_CONTENT_PADDING_TOP = 0;
export const HEADER_MARGIN_BOTTOM = theme.spacing.sm;
