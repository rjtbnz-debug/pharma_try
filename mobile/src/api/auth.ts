import { apiClient } from '@/api/client';
import { Pharmacy } from '@/types/pharmacy';

export interface PharmacyDocumentsPayload {
  pharmacyLicenseUrl?: string;
  businessPermitUrl?: string;
  accreditationCertificateUrl?: string;
  additionalDocumentUrl?: string;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignInResponse {
  accessToken: string;
  refreshToken: string;
  pharmacy: Pharmacy;
}

export interface RegisterPharmacyRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
  licenseNumber?: string;
  address?: string;
  documents?: PharmacyDocumentsPayload;
  additionalNotes?: string;
}

export interface RegisterPharmacyResponse {
  pharmacy: Pharmacy;
  message?: string;
}

export interface ResubmitPharmacyDocumentsRequest {
  email: string;
  documents: PharmacyDocumentsPayload;
  additionalNotes?: string;
  contactName?: string;
  contactPhone?: string;
  licenseNumber?: string;
  address?: string;
}

export interface ResubmitPharmacyDocumentsResponse {
  pharmacy: Pharmacy;
  message?: string;
}

export interface GetCurrentPharmacyResponse {
  pharmacy: Pharmacy;
}

export interface LogoutRequest {
  refreshToken: string;
}

const AUTH_ROUTES = {
  register: '/auth/pharmacy/register',
  login: '/auth/pharmacy/login',
  logout: '/auth/logout',
  currentPharmacy: '/pharmacies/me',
  resubmitDocuments: '/pharmacies/resubmit'
} as const;

export const authApi = {
  async signInWithEmail({ email, password }: SignInRequest): Promise<SignInResponse> {
    const response = await apiClient.post<SignInResponse>(AUTH_ROUTES.login, {
      email,
      password
    });

    return response.data;
  },

  async registerPharmacy(payload: RegisterPharmacyRequest): Promise<RegisterPharmacyResponse> {
    const response = await apiClient.post<RegisterPharmacyResponse>(AUTH_ROUTES.register, payload);
    return response.data;
  },

  async resubmitPharmacyDocuments(
    payload: ResubmitPharmacyDocumentsRequest
  ): Promise<ResubmitPharmacyDocumentsResponse> {
    const response = await apiClient.post<ResubmitPharmacyDocumentsResponse>(
      AUTH_ROUTES.resubmitDocuments,
      payload
    );

    return response.data;
  },

  async getCurrentPharmacy(): Promise<GetCurrentPharmacyResponse> {
    const response = await apiClient.get<GetCurrentPharmacyResponse>(AUTH_ROUTES.currentPharmacy);
    return response.data;
  },

  async logout(payload: LogoutRequest): Promise<void> {
    try {
      await apiClient.post(AUTH_ROUTES.logout, payload);
    } catch (error) {
      // Logging out should not block client-side session clearing; swallow errors silently.
    }
  }
};
