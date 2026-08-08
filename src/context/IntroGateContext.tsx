import React, { createContext, useCallback, useContext, useState } from 'react';
import { storage } from '../lib/storage';

type IntroGateContextValue = {
  introSeen: boolean;
  setIntroSeenFromSplash: (seen: boolean) => void;
  completeIntro: () => Promise<void>;
};

const IntroGateContext = createContext<IntroGateContextValue | null>(null);

export function IntroGateProvider({ children }: { children: React.ReactNode }) {
  const [introSeen, setIntroSeen] = useState(false);

  const setIntroSeenFromSplash = useCallback((seen: boolean) => {
    setIntroSeen(seen);
  }, []);

  const completeIntro = useCallback(async () => {
    await storage.setOnboardingDone();
    setIntroSeen(true);
  }, []);

  return (
    <IntroGateContext.Provider
      value={{ introSeen, setIntroSeenFromSplash, completeIntro }}
    >
      {children}
    </IntroGateContext.Provider>
  );
}

export function useIntroGate() {
  const ctx = useContext(IntroGateContext);
  if (!ctx) throw new Error('useIntroGate must be used within IntroGateProvider');
  return ctx;
}
