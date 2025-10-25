import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface AuthState {
  accessToken: string | null;
  isHydrated: boolean;
  setHydrated: (value: boolean) => void;
  setAccessToken: (token: string | null) => void;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      isHydrated: false,
      setHydrated: (value) => set({ isHydrated: value }),
      setAccessToken: (token) => set({ accessToken: token }),
      signIn: async (token) => {
        set({ accessToken: token });
      },
      signOut: async () => {
        set({ accessToken: null });
      }
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ accessToken: state.accessToken }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      }
    }
  )
);
