import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from './index'

export interface AuthUser {
  id: string
  name: string
  email: string
  roles: string[]
}

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'

export interface AuthState {
  status: AuthStatus
  accessToken: string | null
  accessTokenExpiresAt: number | null
  user: AuthUser | null
  error: string | null
  rememberMe: boolean
}

const REMEMBER_ME_STORAGE_KEY = 'web-admin-remember-me'

const loadRememberMePreference = () => {
  if (typeof window === 'undefined') {
    return false
  }

  try {
    const stored = window.localStorage.getItem(REMEMBER_ME_STORAGE_KEY)
    return stored === 'true'
  } catch (error) {
    console.warn('Unable to load remember-me preference', error)
    return false
  }
}

const persistRememberMePreference = (value: boolean) => {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(REMEMBER_ME_STORAGE_KEY, String(value))
  } catch (error) {
    console.warn('Unable to persist remember-me preference', error)
  }
}

const initialState: AuthState = {
  status: 'checking',
  accessToken: null,
  accessTokenExpiresAt: null,
  user: null,
  error: null,
  rememberMe: loadRememberMePreference(),
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setRememberMe: (state, action: PayloadAction<boolean>) => {
      state.rememberMe = action.payload
      persistRememberMePreference(action.payload)
    },
    setStatus: (state, action: PayloadAction<AuthStatus>) => {
      state.status = action.payload
      if (action.payload === 'unauthenticated') {
        state.accessToken = null
        state.accessTokenExpiresAt = null
        state.user = null
      }
      if (action.payload === 'checking') {
        state.error = null
      }
    },
    setCredentials: (
      state,
      action: PayloadAction<{
        user: AuthUser
        accessToken: string
        accessTokenExpiresAt: number
      }>,
    ) => {
      state.accessToken = action.payload.accessToken
      state.accessTokenExpiresAt = action.payload.accessTokenExpiresAt
      state.user = action.payload.user
      state.error = null
      state.status = 'authenticated'
    },
    clearSession: (state) => {
      state.accessToken = null
      state.accessTokenExpiresAt = null
      state.user = null
      state.status = 'unauthenticated'
      state.error = null
    },
    setAuthError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload
    },
  },
})

export const { setRememberMe, setStatus, setCredentials, clearSession, setAuthError } = authSlice.actions

export const authReducer = authSlice.reducer

export const selectAuthState = (state: RootState) => state.auth
export const selectAuthStatus = (state: RootState) => selectAuthState(state).status
export const selectAuthToken = (state: RootState) => selectAuthState(state).accessToken
export const selectAuthUser = (state: RootState) => selectAuthState(state).user
export const selectIsAuthenticated = (state: RootState) => selectAuthState(state).status === 'authenticated'
export const selectAuthError = (state: RootState) => selectAuthState(state).error
export const selectAccessTokenExpiry = (state: RootState) => selectAuthState(state).accessTokenExpiresAt
export const selectRememberMePreference = (state: RootState) => selectAuthState(state).rememberMe
