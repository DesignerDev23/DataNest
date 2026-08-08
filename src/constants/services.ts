import type { ComponentType } from 'react';
import { ROUTES } from './config';
import { Icons } from '../components/Icons';

export type AppService = {
  id: string;
  label: string;
  subtitle: string;
  route: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  comingSoon?: boolean;
};

export const APP_SERVICES: AppService[] = [
  {
    id: 'data',
    label: 'Data',
    subtitle: 'MTN, Airtel, Glo & 9mobile',
    route: ROUTES.BUY_DATA,
    icon: Icons.Cellular,
  },
  {
    id: 'airtime',
    label: 'Airtime',
    subtitle: 'Any amount, all networks',
    route: ROUTES.AIRTIME,
    icon: Icons.Phone,
  },
  {
    id: 'electricity',
    label: 'Electricity',
    subtitle: 'Pay your power bills',
    route: ROUTES.ELECTRICITY,
    icon: Icons.Flash,
  },
  {
    id: 'cable',
    label: 'Cable TV',
    subtitle: 'DSTV, GOTV & Startimes',
    route: ROUTES.CABLE,
    icon: Icons.Tv,
  },
  {
    id: 'exam',
    label: 'Exam pins',
    subtitle: 'WAEC, NECO & JAMB',
    route: ROUTES.EXAM_PINS,
    icon: Icons.Document,
  },
  {
    id: 'esim',
    label: 'E-SIM',
    subtitle: 'Digital SIM cards',
    route: ROUTES.ESIM,
    icon: Icons.Sim,
    comingSoon: true,
  },
  {
    id: 'flight',
    label: 'Flight ticket',
    subtitle: 'Book local & intl flights',
    route: ROUTES.FLIGHT_TICKET,
    icon: Icons.Airplane,
    comingSoon: true,
  },
  {
    id: 'giftcard',
    label: 'Gift card',
    subtitle: 'Buy & send gift cards',
    route: ROUTES.GIFT_CARD,
    icon: Icons.Gift,
    comingSoon: true,
  },
];
