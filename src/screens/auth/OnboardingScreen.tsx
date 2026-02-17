import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { theme } from '../../constants/theme';
import { storage } from '../../lib/storage';
import { Icons } from '../../components/Icons';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: 'Cellular' as const,
    title: 'Cheapest data in town',
    subtitle: 'Compare MTN, Airtel & Glo and buy the best price every time.',
  },
  {
    id: '2',
    icon: 'Calendar' as const,
    title: 'Schedule your data',
    subtitle: 'Set “Buy 1GB every Monday” and never run out again.',
  },
  {
    id: '3',
    icon: 'People' as const,
    title: 'Buy for friends',
    subtitle: 'Send data to multiple numbers in one go. Easy group purchase.',
  },
];

const SLIDE_ICONS = {
  Cellular: Icons.Cellular,
  Calendar: Icons.Calendar,
  People: Icons.People,
};

type OnboardingScreenProps = {
  onFinish: () => void;
};

export function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  const [index, setIndex] = useState(0);

  const handleNext = async () => {
    if (index < SLIDES.length - 1) {
      setIndex(index + 1);
    } else {
      await storage.setOnboardingDone();
      onFinish();
    }
  };

  return (
    <SafeView style={styles.container}>
      <FlatList
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) =>
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => {
          const IconComp = SLIDE_ICONS[item.icon];
          return (
            <View style={[styles.slide, { width }]}>
              <View style={styles.slideIcon}>
                <IconComp size={64} color={theme.colors.primary} />
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
          );
        }}
      />
      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === index && styles.dotActive]}
            />
          ))}
        </View>
        <Button
          title={index === SLIDES.length - 1 ? 'Get started' : 'Next'}
          onPress={handleNext}
          style={styles.btn}
        />
      </View>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  slideIcon: { marginBottom: theme.spacing.lg },
  title: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 24,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: theme.spacing.lg,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.border,
  },
  dotActive: {
    backgroundColor: theme.colors.primary,
    width: 24,
  },
  btn: { width: '100%' },
});
