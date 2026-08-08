import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Share,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { Icons } from '../../components/Icons';
import { useToast } from '../../hooks';
import { APP_NAME } from '../../constants/config';
import type { ReferralProgram } from '../../types/api';

type ReferralData = {
  code?: string;
  referralCode?: string;
  referralCount?: number;
  earnings?: number;
  program?: ReferralProgram;
  stats?: {
    totalReferrals?: number;
    activeReferrals?: number;
    totalEarnings?: number;
    totalRewards?: number;
  };
  recentRewards?: Array<{ amount?: number; createdAt?: string; referredUser?: string }>;
  [key: string]: unknown;
};

export function ReferralsScreen() {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const toast = useToast();
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.referrals.get();
      const d = (res.data as { data?: ReferralData })?.data ?? (res.data as ReferralData);
      setData(d || { referralCode: '—', stats: { totalReferrals: 0, totalEarnings: 0 } });
    } catch {
      setData({ referralCode: '—', stats: { totalReferrals: 0, totalEarnings: 0 } });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const code = data?.referralCode ?? data?.code ?? '—';
  const referralCount = data?.stats?.totalReferrals ?? data?.referralCount ?? 0;
  const earnings =
    data?.stats?.totalEarnings ?? data?.stats?.totalRewards ?? data?.earnings ?? 0;
  const rewardAmount = data?.program?.rewardAmount ?? 100;
  const minPurchase = data?.program?.minPurchaseAmount ?? 500;

  const copyCode = async () => {
    await Clipboard.setStringAsync(code);
    toast.show('Referral code copied', 'success');
  };

  const shareCode = async () => {
    try {
      await Share.share({
        message: `Use my ${APP_NAME} referral code ${code} for cheap data & airtime! Earn ₦${rewardAmount} when you buy VTU worth ₦${minPurchase}+.`,
        title: `${APP_NAME} Referral`,
      });
    } catch {
      // user cancelled
    }
  };

  if (loading) {
    return (
      <SafeView style={styles.container}>
        <View style={{ paddingHorizontal: pad }}>
          <ScreenHeader title="Referrals" subtitle="Share your code and earn" />
        </View>
        <View style={[styles.skeletonWrap, { paddingHorizontal: pad }]}>
          <Skeleton height={140} style={styles.skeleton} />
          <Skeleton height={100} style={styles.skeleton} />
        </View>
      </SafeView>
    );
  }

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Referrals" subtitle="Share your code and earn when friends join" />

        <View style={styles.programBanner}>
          <Text style={styles.programText}>
            Earn ₦{Number(rewardAmount).toLocaleString()} when your referral buys VTU worth ₦
            {Number(minPurchase).toLocaleString()}+
          </Text>
        </View>

        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>Your referral code</Text>
          <Text style={styles.codeValue} selectable>
            {code}
          </Text>
          <View style={styles.codeActions}>
            <TouchableOpacity style={styles.codeBtnOutline} onPress={copyCode}>
              <Icons.Copy size={18} color={theme.colors.primary} />
              <Text style={styles.codeBtnOutlineText}>Copy</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.codeBtnPrimary} onPress={shareCode}>
              <Icons.Share size={18} color={theme.colors.white} />
              <Text style={styles.codeBtnPrimaryText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBlock}>
            <Text style={styles.statLabel}>Referrals</Text>
            <Text style={styles.statValue}>{referralCount}</Text>
          </View>
          <View style={styles.statBlock}>
            <Text style={styles.statLabel}>Earnings</Text>
            <Text style={styles.statValue}>₦{Number(earnings).toLocaleString('en-NG')}</Text>
          </View>
        </View>

        {data?.recentRewards && data.recentRewards.length > 0 ? (
          <View style={styles.rewardsSection}>
            <Text style={styles.rewardsTitle}>Recent rewards</Text>
            {data.recentRewards.slice(0, 5).map((r, i) => (
              <View key={i} style={styles.rewardRow}>
                <Text style={styles.rewardAmount}>+₦{Number(r.amount ?? 0).toLocaleString()}</Text>
                <Text style={styles.rewardMeta}>
                  {r.referredUser || 'Referral purchase'}
                  {r.createdAt
                    ? ` · ${new Date(r.createdAt).toLocaleDateString()}`
                    : ''}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { paddingTop: 0, paddingBottom: theme.spacing.xxl },
  programBanner: {
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55,0.25)',
  },
  programText: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 14,
    color: theme.colors.text,
    textAlign: 'center',
    lineHeight: 20,
  },
  codeCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  codeLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  codeValue: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 18,
    color: theme.colors.primary,
    marginBottom: theme.spacing.lg,
  },
  codeActions: { flexDirection: 'row', gap: theme.spacing.md },
  codeBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  codeBtnOutlineText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.primary,
  },
  codeBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
  },
  codeBtnPrimaryText: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.white,
  },
  statsRow: { flexDirection: 'row', gap: theme.spacing.md, marginBottom: theme.spacing.lg },
  statBlock: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
  },
  statLabel: {
    fontFamily: theme.typography.fontFamilyMedium,
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  statValue: {
    fontFamily: theme.typography.fontFamilyBold,
    fontSize: 20,
    color: theme.colors.text,
  },
  rewardsSection: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
  },
  rewardsTitle: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 15,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  rewardRow: {
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rewardAmount: {
    fontFamily: theme.typography.fontFamilySemiBold,
    fontSize: 14,
    color: theme.colors.success,
  },
  rewardMeta: {
    fontFamily: theme.typography.fontFamily,
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  skeletonWrap: { padding: theme.spacing.md },
  skeleton: { marginBottom: theme.spacing.md, borderRadius: theme.borderRadius.lg },
});
