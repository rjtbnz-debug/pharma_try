import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { Pharmacy, PharmacyStatus, PharmacyStatusHistoryEntry } from '@/types/pharmacy';

export interface OnboardingStatus {
  status: PharmacyStatus;
  email: string;
  name?: string;
  message?: string;
  rejectionReason?: string | null;
  statusHistory?: PharmacyStatusHistoryEntry[];
  updatedAt?: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  pharmacy: Pharmacy;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  pharmacy: Pharmacy | null;
  onboardingStatus: OnboardingStatus | null;
  isHydrated: boolean;
  setHydrated: (value: boolean) => void;
  signIn: (session: AuthSession) => Promise<void>;
  signOut: () => Promise<void>;
  setPharmacy: (pharmacy: Pharmacy | null) => void;
  setOnboardingStatus: (status: OnboardingStatus | null) => void;
  clearOnboardingStatus: () => void;
}

let secureStoreAvailabilityPromise: Promise<boolean> | null = null;

const isSecureStoreAvailable = async () => {
  if (!secureStoreAvailabilityPromise) {
    secureStoreAvailabilityPromise = SecureStore.isAvailableAsync()
      .then((available) => available)
      .catch(() => false);
  }

  return secureStoreAvailabilityPromise;
};

const createSecureStorage = (): StateStorage => ({
  getItem: async (name) => {
    const isSecure = await isSecureStoreAvailable();

    if (isSecure) {
      try {
        const value = await SecureStore.getItemAsync(name);
        if (value !== null) {
          return value;
        }
      } catch (error) {
        // Fallback to AsyncStorage if secure store access fails.
      }
    }

    return AsyncStorage.getItem(name);
  },
  setItem: async (name, value) => {
    const isSecure = await isSecureStoreAvailable();

    if (isSecure) {
      try {
        await SecureStore.setItemAsync(name, value);
        await AsyncStorage.removeItem(name);
        return;
      } catch (error) {
        // Fallback to AsyncStorage if secure store write fails.
      }
    }

    await AsyncStorage.setItem(name, value);
  },
  removeItem: async (name) => {
    const isSecure = await isSecureStoreAvailable();

    if (isSecure) {
      try {
        await SecureStore.deleteItemAsync(name);
      } catch (error) {
        // Ignore secure store removal errors and fall back to AsyncStorage.
      }
    }

    await AsyncStorage.removeItem(name);
  }
});

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      pharmacy: null,
      onboardingStatus: null,
      isHydrated: false,
      setHydrated: (value) => set({ isHydrated: value }),
      signIn: async ({ accessToken, refreshToken, pharmacy }) => {
        set({ accessToken, refreshToken, pharmacy, onboardingStatus: null });
      },
      signOut: async () => {
        set({ accessToken: null, refreshToken: null, pharmacy: null, onboardingStatus: null });
      },
      setPharmacy: (pharmacy) => set({ pharmacy }),
      setOnboardingStatus: (status) => set({ onboardingStatus: status }),
      clearOnboardingStatus: () => set({ onboardingStatus: null })
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(createSecureStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        pharmacy: state.pharmacy,
        onboardingStatus: state.onboardingStatus
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      }
    }
  )
);
