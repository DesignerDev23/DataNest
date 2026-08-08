import { theme } from './theme';

/** Shared compact sizing — keeps the app feeling tighter without rewriting every screen. */
export const UI = {
  title: 16,
  titleLg: 18,
  subtitle: 11,
  body: 13,
  bodySm: 12,
  caption: 10,
  iconSm: 18,
  iconMd: 20,
  iconLg: 22,
  cardPad: 14,
  sectionGap: 12,
  balanceAmount: 26,
} as const;

export const TAB_BAR_PADDING_BOTTOM = 112;

export function getScreenPadding(width: number) {
  return width > 400 ? 18 : 14;
}

export const screenHeaderTitle = {
  fontFamily: theme.typography.fontFamilyBold,
  fontSize: UI.title,
  color: theme.colors.text,
} as const;

export const screenHeaderSubtitle = {
  fontFamily: theme.typography.fontFamily,
  fontSize: UI.subtitle,
  color: theme.colors.textSecondary,
  marginTop: 2,
} as const;

export const SCREEN_CONTENT_PADDING_TOP = 0;
export const HEADER_MARGIN_BOTTOM = theme.spacing.xs;
