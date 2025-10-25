import { useCallback, useMemo, useState } from 'react';
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/store/authStore';

interface SignInCredentials {
  email: string;
  password: string;
}

export const useAuth = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const accessToken = useAuthStore((state) => state.accessToken);
  const signInStore = useAuthStore((state) => state.signIn);
  const signOutStore = useAuthStore((state) => state.signOut);

  const signIn = useCallback(
    async ({ email, password }: SignInCredentials) => {
      setIsSubmitting(true);
      try {
        const { token } = await authApi.signInWithEmail({ email, password });
        await signInStore(token);
      } finally {
        setIsSubmitting(false);
      }
    },
    [signInStore]
  );

  const signOut = useCallback(async () => {
    await signOutStore();
  }, [signOutStore]);

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(accessToken),
      accessToken,
      signIn,
      signOut,
      isSubmitting
    }),
    [accessToken, signIn, signOut, isSubmitting]
  );

  return value;
};
