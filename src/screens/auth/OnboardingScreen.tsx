import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/Button';
import { GoldGradient } from '../../components/GoldGradient';
import { theme } from '../../constants/theme';
import { APP_NAME, APP_TAGLINE } from '../../constants/config';
import { useIntroGate } from '../../context/IntroGateContext';
import { Icons } from '../../components/Icons';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: Icons.Cellular,
    title: 'Premium data prices',
    subtitle: 'Compare MTN, Airtel, Glo & 9mobile — always get the best deal.',
    highlight: 'Save more every purchase',
  },
  {
    id: '2',
    icon: Icons.Calendar,
    title: 'Schedule & forget',
    subtitle: 'Set recurring data buys and never run out mid-week again.',
    highlight: 'Automate your data',
  },
  {
    id: '3',
    icon: Icons.Wallet,
    title: 'Instant wallet funding',
    subtitle: 'Transfer to your dedicated account — balance updates automatically.',
    highlight: 'Bank transfer, zero stress',
  },
  {
    id: '4',
    icon: Icons.People,
    title: 'Earn with referrals',
    subtitle: 'Share your code, earn rewards when friends buy data on Inyass.',
    highlight: 'Grow together',
  },
];

export function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { completeIntro } = useIntroGate();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);

  const finish = () => completeIntro();

  const handleNext = async () => {
    if (index < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true });
      setIndex(index + 1);
    } else {
      await finish();
    }
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const slide = SLIDES[index];
  const IconComp = slide.icon;

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.glowOrb} pointerEvents="none" />
      <View style={styles.glowOrbBottom} pointerEvents="none" />

      <View style={styles.topBrand}>
        <BrandLogo size={36} showGlow />
        <View>
          <Text style={styles.brandName}>{APP_NAME}</Text>
          <Text style={styles.brandTag}>{APP_TAGLINE}</Text>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const SlideIcon = item.icon;
          return (
            <View style={[styles.slide, { width }]}>
              <View style={styles.iconRing}>
                <GoldGradient style={styles.iconRingGradient} variant="diagonal">
                  <SlideIcon size={48} color={theme.colors.black} />
                </GoldGradient>
              </View>
              <View style={styles.highlightPill}>
                <Text style={styles.highlightText}>{item.highlight}</Text>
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
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button
          title={index === SLIDES.length - 1 ? 'Get started' : 'Next'}
          onPress={handleNext}
          style={styles.btn}
          icon={<IconComp size={18} color={theme.colors.black} />}
        />
        {index < SLIDES.length - 1 ? (
          <Button
            title="Skip"
            variant="ghost"
            onPress={finish}
            style={styles.skipBtn}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  glowOrb: {
    position: 'absolute',
    top: 40,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
  },
  glowOrbBottom: {
    position: 'absolute',
    bottom: 120,
    left: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(184, 134, 11, 0.08)',
  },
  topBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  brandName: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 16,
    color: theme.colors.primary,
  },
  brandTag: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingBottom: theme.spacing.xl,
  },
  iconRing: {
    marginBottom: theme.spacing.lg,
    borderRadius: 56,
    overflow: 'hidden',
    ...theme.shadows.gold,
  },
  iconRingGradient: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 48,
  },
  highlightPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.borderGold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    marginBottom: theme.spacing.md,
  },
  highlightText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.primaryLight,
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 28,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 320,
  },
  footer: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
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
    width: 28,
  },
  btn: { width: '100%' },
  skipBtn: { marginTop: theme.spacing.sm },
});
