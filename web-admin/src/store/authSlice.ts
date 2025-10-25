import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from './index'

export interface AuthUser {
  id?: string
  name: string
  email?: string
}

export interface AuthState {
  token: string | null
  user: AuthUser | null
}

export const AUTH_STORAGE_KEY = 'web-admin-auth'

export const loadAuthState = (): AuthState => {
  if (typeof window === 'undefined') {
    return { token: null, user: null }
  }

  try {
    const storedValue = window.localStorage.getItem(AUTH_STORAGE_KEY)

    if (!storedValue) {
      return { token: null, user: null }
    }

    const parsed = JSON.parse(storedValue) as AuthState

    return {
      token: parsed.token ?? null,
      user: parsed.user ?? null,
    }
  } catch (error) {
    console.warn('Unable to restore authentication state', error)
    return { token: null, user: null }
  }
}

export const persistAuthState = (state: AuthState) => {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state))
  } catch (error) {
    console.warn('Unable to persist authentication state', error)
  }
}

export const clearAuthState = () => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY)
}

const initialState: AuthState = loadAuthState()

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ token: string; user: AuthUser }>,
    ) => {
      state.token = action.payload.token
      state.user = action.payload.user
    },
    logout: (state) => {
      state.token = null
      state.user = null
    },
  },
})

export const { setCredentials, logout } = authSlice.actions
export const authReducer = authSlice.reducer

export const selectAuth = (state: RootState) => state.auth
export const selectAuthToken = (state: RootState) => selectAuth(state).token
export const selectAuthUser = (state: RootState) => selectAuth(state).user
export const selectIsAuthenticated = (state: RootState) => Boolean(selectAuth(state).token)
