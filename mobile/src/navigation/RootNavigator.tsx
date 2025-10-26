import React, { useEffect, useRef } from 'react';
import { AppNavigator } from './AppNavigator';
import { AuthNavigator } from './AuthNavigator';
import { SplashScreen } from '@/screens/SplashScreen';
import { useAuthStore } from '@/store/authStore';
import { useAuth } from '@/hooks/useAuth';

export const RootNavigator = () => {
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const { pharmacy, loadProfile, isRefreshingProfile, signOut } = useAuth();

  const hasRequestedProfile = useRef(false);

  useEffect(() => {
    if (!useAuthStore.persist.hasHydrated()) {
      useAuthStore.persist.rehydrate();
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      hasRequestedProfile.current = false;
    }
  }, [isHydrated]);

  useEffect(() => {
    if (isHydrated && accessToken && !pharmacy && !hasRequestedProfile.current) {
      hasRequestedProfile.current = true;
      loadProfile().catch(() => {
        hasRequestedProfile.current = false;
      });
    }
  }, [isHydrated, accessToken, pharmacy, loadProfile]);

  useEffect(() => {
    if (accessToken && pharmacy && pharmacy.status !== 'APPROVED') {
      signOut().catch(() => undefined);
    }
  }, [accessToken, pharmacy, signOut]);

  if (!isHydrated) {
    return <SplashScreen message="Preparing your workspace..." />;
  }

  if (accessToken) {
    if (!pharmacy || isRefreshingProfile) {
      return <SplashScreen message="Loading your pharmacy account..." />;
    }

    if (pharmacy.status === 'APPROVED') {
      return <AppNavigator />;
    }

    return <SplashScreen message="Hang tight while we update your account..." />;
  }

  return <AuthNavigator />;
};
