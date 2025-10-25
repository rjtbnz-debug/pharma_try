import { apiClient } from '@/api/client';

interface SignInRequest {
  email: string;
  password: string;
}

interface SignInResponse {
  token: string;
}

export const authApi = {
  async signInWithEmail({ email, password }: SignInRequest): Promise<SignInResponse> {
    // Placeholder implementation. Replace with real API integration when available.
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    if (__DEV__) {
      // Simulate network latency in development to help test loading states.
      await new Promise((resolve) => setTimeout(resolve, 600));
    }

    // Example of using the configured API client
    try {
      const response = await apiClient.post<SignInResponse>('/auth/sign-in', {
        email,
        password
      });

      return response.data;
    } catch (error: unknown) {
      const isNetworkError =
        typeof error === 'object' &&
        error !== null &&
        'request' in error &&
        !('response' in (error as Record<string, unknown>));

      if (isNetworkError) {
        // Fallback mocked token when API is not yet implemented or the network is offline.
        return { token: 'mock-token' };
      }

      throw error;
    }
  }
};
