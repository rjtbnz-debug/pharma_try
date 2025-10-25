import { apiClient } from './client'

export interface AuthResponse {
  user: {
    id: string
    name: string
    email: string
    roles: string[]
  }
  accessToken: string
  accessTokenExpiresAt: number
  refreshTokenExpiresAt: number
}

export const loginRequest = async (payload: {
  email: string
  password: string
  rememberMe: boolean
}): Promise<AuthResponse> => {
  const response = await apiClient.post('/auth/login', payload)
  return response.data.data
}

export const refreshRequest = async (): Promise<AuthResponse> => {
  const response = await apiClient.post('/auth/refresh')
  return response.data.data
}

export const logoutRequest = async (): Promise<void> => {
  await apiClient.post('/auth/logout')
}

export const fetchProfile = async (): Promise<{ user: AuthResponse['user']; accessTokenExpiresAt: number | null }> => {
  const response = await apiClient.get('/auth/me')
  return response.data.data
}
