import React, { useEffect } from 'react';
import { AppNavigator } from './AppNavigator';
import { AuthNavigator } from './AuthNavigator';
import { SplashScreen } from '@/screens/SplashScreen';
import { useAuthStore } from '@/store/authStore';

export const RootNavigator = () => {
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (!useAuthStore.persist.hasHydrated()) {
      useAuthStore.persist.rehydrate();
    }
  }, []);

  if (!isHydrated) {
    return <SplashScreen message="Preparing your workspace..." />;
  }

  if (accessToken) {
    return <AppNavigator />;
  }

  return <AuthNavigator />;
};
