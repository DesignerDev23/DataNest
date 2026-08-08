# Inyass Data

**Cheapest data & airtime hub** — A production-ready React Native (Expo) VTU app for students and cheap data users in Nigeria.

## Brand

- **Name:** Inyass Data  
- **Tagline:** Cheapest data & airtime hub  
- **Audience:** Students + cheap data users  
- **Primary:** `#12B76A` (Green) · **Secondary:** `#067647` · **Background:** `#F6FFF9`  
- **Font:** Outfit  

## Tech

- **React Native** (Expo SDK 54)
- **TypeScript**
- **React Navigation** (native stack + bottom tabs)
- **Axios** (API client, interceptors, token refresh on 401)
- **expo-secure-store** (tokens, onboarding, scheduled purchases, data usage)
- **Outfit** via `@expo-google-fonts/outfit`

## Backend

- **Base URL:** `https://nurain-data.onrender.com/api/v1`
- **Auth:** `Authorization: Bearer <token>`
- Tokens stored in secure storage; refresh on 401.

## Features

### Unique

1. **Smart data price comparison** — “Cheapest network today” with MTN/Airtel/Glo and “Best price” badges on Buy Data.
2. **Auto data scheduler** — Schedule “Buy 1GB every Monday” (stored locally; UI ready).
3. **Group data purchase** — Send same plan to multiple numbers in one flow.
4. **Daily cheap data deal banner** — Rotating promo on Home; tap → Buy Data.
5. **Data usage tracker** — Local only: enter total GB and used GB, see progress bar.

### Core

- **Auth:** Splash → Onboarding → Login / Register / Forgot password  
- **Main tabs:** Home · Buy Data · Wallet · Transactions · Profile  
- **Wallet:** Balance, fund (Paystack), ledger, pull refresh  
- **Buy Data:** Network selector, plans, phone, schedule option, group option, idempotency  
- **Airtime, Electricity, Cable, Exam pins** — Full forms and API calls  
- **Transactions:** List, filters (Data/Airtime/Electricity/…), detail screen  
- **Referrals:** Code, copy/share, earnings, count  
- **Profile:** View, edit, change password, logout  

## Run

```bash
npm install
npx expo start
```

Then open in Expo Go (Android/iOS) or run `npx expo run:android` / `npx expo run:ios`.

## Project structure

```
src/
  api/           # Axios client, interceptors, endpoints
  components/    # Button, Input, Card, Skeleton, SafeView, SuccessOverlay
  constants/     # theme, config, ROUTES, NETWORKS
  context/       # AuthContext
  hooks/         # useToast (ToastProvider)
  lib/           # storage (secure store helpers)
  navigation/    # RootNavigator, MainTabs (stack + bottom tabs)
  screens/
    auth/        # Splash, Onboarding, Login, Register, ForgotPassword
    main/        # Home, BuyData, Wallet, Transactions, Profile, FundWallet,
                 # WalletHistory, TransactionDetail, DataScheduler, ScheduledList,
                 # GroupData, DataUsageTracker, Airtime, Electricity, Cable, ExamPins,
                 # Referrals, EditProfile, ChangePassword
```

## API usage

- **Auth:** login, register, forgot-password; token + refresh in headers.  
- **Wallet:** `GET /wallet/balance`, `GET /wallet/ledger`, `POST /payments/paystack/initialize`.  
- **VTU:** `POST /vtu/data`, `POST /vtu/airtime`, `POST /vtu/electricity`, `POST /vtu/cable`, `POST /vtu/exam` (with `Idempotency-Key` where needed).  
- **Transactions:** `GET /transactions`, `GET /transactions/:id`.  
- **Referrals:** `GET /referrals`.  
- **Profile:** `GET /profile`, `PATCH /profile`, change-password.

Adjust request/response shapes in `src/api/endpoints.ts` and `src/api/client.ts` if your backend differs.
