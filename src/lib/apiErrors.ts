import { ROUTES } from '../constants/config';

type NavigationLike = {
  navigate: (name: string, params?: Record<string, unknown>) => void;
};

export function getApiErrorMessage(err: unknown): string {
  const axiosErr = err as {
    response?: { status?: number; data?: { message?: string; error?: string } };
    message?: string;
  };
  const data = axiosErr.response?.data;
  return data?.message || data?.error || axiosErr.message || 'Something went wrong';
}

export function handleApiError(
  err: unknown,
  navigation?: NavigationLike,
  toast?: { show: (msg: string, type: 'error' | 'success') => void }
): string {
  const status = (err as { response?: { status?: number } })?.response?.status;
  const msg = getApiErrorMessage(err);

  if (status === 410 && navigation) {
    toast?.show('Funding method changed — use bank transfer', 'error');
    navigation.navigate(ROUTES.FUND_WALLET);
    return msg;
  }

  if (status === 401) {
    return msg;
  }

  const lower = msg.toLowerCase();
  if (navigation && (lower.includes('onboarding') || lower.includes('kyc') || lower.includes('identity'))) {
    toast?.show('Please complete account verification', 'error');
    navigation.navigate(ROUTES.KYC_ONBOARDING);
    return msg;
  }

  if (navigation && lower.includes('insufficient') && lower.includes('balance')) {
    toast?.show('Insufficient wallet balance', 'error');
    navigation.navigate(ROUTES.FUND_WALLET);
    return msg;
  }

  return msg;
}
