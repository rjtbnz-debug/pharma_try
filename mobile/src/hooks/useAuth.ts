import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  authApi,
  RegisterPharmacyRequest,
  RegisterPharmacyResponse,
  ResubmitPharmacyDocumentsRequest,
  ResubmitPharmacyDocumentsResponse,
  SignInRequest,
  SignInResponse
} from '@/api/auth';
import { useAuthStore } from '@/store/authStore';
import { OnboardingStatus } from '@/store/authStore';
import {
  extractRejectionReason,
  isStatusError,
  messageIndicatesPending,
  messageIndicatesRejected,
  parseApiError,
  ParsedApiError
} from '@/utils/apiError';
import { Pharmacy } from '@/types/pharmacy';

export interface SignInCredentials extends SignInRequest {}
export type RegisterPharmacyPayload = RegisterPharmacyRequest;
export type ResubmitPharmacyPayload = ResubmitPharmacyDocumentsRequest;

export interface UseAuthValue {
  isAuthenticated: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  pharmacy: Pharmacy | null;
  onboardingStatus: OnboardingStatus | null;
  signIn: (credentials: SignInCredentials) => Promise<SignInResponse>;
  register: (payload: RegisterPharmacyPayload) => Promise<RegisterPharmacyResponse>;
  resubmit: (payload: ResubmitPharmacyPayload) => Promise<ResubmitPharmacyDocumentsResponse>;
  signOut: () => Promise<void>;
  loadProfile: () => Promise<Pharmacy | null>;
  clearOnboardingStatus: () => void;
  isSigningIn: boolean;
  isRegistering: boolean;
  isResubmitting: boolean;
  isRefreshingProfile: boolean;
}

const normalizeEmail = (value: string) => value.trim().toLowerCase();

export const useAuth = (): UseAuthValue => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isResubmitting, setIsResubmitting] = useState(false);
  const [isRefreshingProfile, setIsRefreshingProfile] = useState(false);

  const accessToken = useAuthStore((state) => state.accessToken);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const pharmacy = useAuthStore((state) => state.pharmacy);
  const onboardingStatus = useAuthStore((state) => state.onboardingStatus);
  const signInStore = useAuthStore((state) => state.signIn);
  const signOutStore = useAuthStore((state) => state.signOut);
  const setPharmacyStore = useAuthStore((state) => state.setPharmacy);
  const setOnboardingStatus = useAuthStore((state) => state.setOnboardingStatus);
  const clearOnboardingStatus = useAuthStore((state) => state.clearOnboardingStatus);

  const queryClient = useQueryClient();

  const handleForbiddenState = useCallback(
    (apiError: ParsedApiError, email: string) => {
      if (messageIndicatesPending(apiError.message)) {
        const status: OnboardingStatus = {
          status: 'PENDING',
          email,
          message: apiError.message,
          updatedAt: new Date().toISOString()
        };
        setOnboardingStatus(status);
      } else if (messageIndicatesRejected(apiError.message)) {
        const status: OnboardingStatus = {
          status: 'REJECTED',
          email,
          message: apiError.message,
          rejectionReason: extractRejectionReason(apiError.message),
          updatedAt: new Date().toISOString()
        };
        setOnboardingStatus(status);
      }
    },
    [setOnboardingStatus]
  );

  const signIn = useCallback(
    async ({ email, password }: SignInCredentials) => {
      const normalizedEmail = normalizeEmail(email);
      setIsSigningIn(true);

      try {
        const session = await authApi.signInWithEmail({ email: normalizedEmail, password });
        await signInStore(session);
        clearOnboardingStatus();
        return session;
      } catch (error: unknown) {
        const apiError = parseApiError(error);

        if (isStatusError(apiError, 403)) {
          handleForbiddenState(apiError, normalizedEmail);
        }

        throw apiError;
      } finally {
        setIsSigningIn(false);
      }
    },
    [signInStore, clearOnboardingStatus, handleForbiddenState]
  );

  const register = useCallback(
    async (payload: RegisterPharmacyPayload) => {
      setIsRegistering(true);
      const normalizedPayload: RegisterPharmacyPayload = {
        ...payload,
        email: normalizeEmail(payload.email)
      };

      try {
        const response = await authApi.registerPharmacy(normalizedPayload);
        const { pharmacy: registeredPharmacy, message } = response;

        const status: OnboardingStatus = {
          status: registeredPharmacy.status,
          email: registeredPharmacy.email,
          name: registeredPharmacy.name,
          message:
            message ??
            'Your pharmacy registration has been submitted. We will notify you once it is reviewed.',
          rejectionReason: registeredPharmacy.rejectionReason,
          statusHistory: registeredPharmacy.statusHistory,
          updatedAt: new Date().toISOString()
        };

        setOnboardingStatus(status);
        return response;
      } catch (error: unknown) {
        throw parseApiError(error);
      } finally {
        setIsRegistering(false);
      }
    },
    [setOnboardingStatus]
  );

  const resubmit = useCallback(
    async (payload: ResubmitPharmacyPayload) => {
      setIsResubmitting(true);
      const normalizedPayload: ResubmitPharmacyPayload = {
        ...payload,
        email: normalizeEmail(payload.email)
      };

      try {
        const response = await authApi.resubmitPharmacyDocuments(normalizedPayload);
        const { pharmacy: updatedPharmacy, message } = response;

        const status: OnboardingStatus = {
          status: updatedPharmacy.status,
          email: updatedPharmacy.email,
          name: updatedPharmacy.name,
          message:
            message ??
            'Your documents have been resubmitted. We will review your information shortly.',
          rejectionReason: updatedPharmacy.rejectionReason,
          statusHistory: updatedPharmacy.statusHistory,
          updatedAt: new Date().toISOString()
        };

        setOnboardingStatus(status);
        return response;
      } catch (error: unknown) {
        throw parseApiError(error);
      } finally {
        setIsResubmitting(false);
      }
    },
    [setOnboardingStatus]
  );

  const loadProfile = useCallback(async () => {
    if (!accessToken) {
      return null;
    }

    setIsRefreshingProfile(true);

    try {
      const response = await authApi.getCurrentPharmacy();
      setPharmacyStore(response.pharmacy);
      return response.pharmacy;
    } catch (error: unknown) {
      const apiError = parseApiError(error);

      if (isStatusError(apiError, 401)) {
        await signOutStore();
      }

      throw apiError;
    } finally {
      setIsRefreshingProfile(false);
    }
  }, [accessToken, setPharmacyStore, signOutStore]);

  const signOut = useCallback(async () => {
    if (refreshToken) {
      await authApi.logout({ refreshToken });
    }

    await signOutStore();
    clearOnboardingStatus();
    queryClient.clear();
  }, [refreshToken, signOutStore, clearOnboardingStatus, queryClient]);

  return useMemo(
    () => ({
      isAuthenticated: Boolean(accessToken && pharmacy),
      accessToken,
      refreshToken,
      pharmacy,
      onboardingStatus,
      signIn,
      register,
      resubmit,
      signOut,
      loadProfile,
      clearOnboardingStatus,
      isSigningIn,
      isRegistering,
      isResubmitting,
      isRefreshingProfile
    }),
    [
      accessToken,
      refreshToken,
      pharmacy,
      onboardingStatus,
      signIn,
      register,
      resubmit,
      signOut,
      loadProfile,
      clearOnboardingStatus,
      isSigningIn,
      isRegistering,
      isResubmitting,
      isRefreshingProfile
    ]
  );
};
