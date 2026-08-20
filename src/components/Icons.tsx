import React from 'react';
import { ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../constants/theme';

type IconProps = {
  name: keyof typeof Ionicons.glyphMap;
  size?: number;
  color?: string;
  style?: ViewStyle;
};

const defaultSize = 24;
const defaultColor = theme.colors.text;

export function Icon({ name, size = defaultSize, color = defaultColor, style }: IconProps) {
  return <Ionicons name={name} size={size} color={color} style={style} />;
}

// Named exports for semantic use across the app
export const Icons = {
  Home: (props: Partial<IconProps>) => <Icon name="home" {...props} />,
  Data: (props: Partial<IconProps>) => <Icon name="cellular" {...props} />,
  Grid: (props: Partial<IconProps>) => <Icon name="grid" {...props} />,
  Wallet: (props: Partial<IconProps>) => <Icon name="wallet" {...props} />,
  List: (props: Partial<IconProps>) => <Icon name="list" {...props} />,
  Person: (props: Partial<IconProps>) => <Icon name="person" {...props} />,
  Phone: (props: Partial<IconProps>) => <Icon name="call" {...props} />,
  Flash: (props: Partial<IconProps>) => <Icon name="flash" {...props} />,
  Tv: (props: Partial<IconProps>) => <Icon name="tv" {...props} />,
  Document: (props: Partial<IconProps>) => <Icon name="document-text" {...props} />,
  Gift: (props: Partial<IconProps>) => <Icon name="gift" {...props} />,
  Flame: (props: Partial<IconProps>) => <Icon name="flame" {...props} />,
  Checkmark: (props: Partial<IconProps>) => <Icon name="checkmark-circle" {...props} />,
  Close: (props: Partial<IconProps>) => <Icon name="close" {...props} />,
  Mail: (props: Partial<IconProps>) => <Icon name="mail" {...props} />,
  Cellular: (props: Partial<IconProps>) => <Icon name="cellular" {...props} />,
  Calendar: (props: Partial<IconProps>) => <Icon name="calendar" {...props} />,
  Time: (props: Partial<IconProps>) => <Icon name="time-outline" {...props} />,
  People: (props: Partial<IconProps>) => <Icon name="people" {...props} />,
  Stats: (props: Partial<IconProps>) => <Icon name="stats-chart" {...props} />,
  Search: (props: Partial<IconProps>) => <Icon name="search" {...props} />,
  Filter: (props: Partial<IconProps>) => <Icon name="filter" {...props} />,
  ChevronForward: (props: Partial<IconProps>) => <Icon name="chevron-forward" {...props} />,
  ChevronBack: (props: Partial<IconProps>) => <Icon name="chevron-back" {...props} />,
  ArrowForward: (props: Partial<IconProps>) => <Icon name="arrow-forward" {...props} />,
  LockClosed: (props: Partial<IconProps>) => <Icon name="lock-closed" {...props} />,
  Eye: (props: Partial<IconProps>) => <Icon name="eye-outline" {...props} />,
  EyeOff: (props: Partial<IconProps>) => <Icon name="eye-off-outline" {...props} />,
  Trash: (props: Partial<IconProps>) => <Icon name="trash-outline" {...props} />,
  Create: (props: Partial<IconProps>) => <Icon name="pencil" {...props} />,
  Share: (props: Partial<IconProps>) => <Icon name="share-social" {...props} />,
  Copy: (props: Partial<IconProps>) => <Icon name="copy" {...props} />,
  Bell: (props: Partial<IconProps>) => <Icon name="notifications" {...props} />,
  Sim: (props: Partial<IconProps>) => <Icon name="hardware-chip-outline" {...props} />,
  Airplane: (props: Partial<IconProps>) => <Icon name="airplane" {...props} />,
} as const;
