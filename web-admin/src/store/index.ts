import { configureStore } from '@reduxjs/toolkit'
import { authReducer, clearAuthState, persistAuthState } from './authSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
  },
})

let previousAuthState = store.getState().auth

store.subscribe(() => {
  const nextAuthState = store.getState().auth

  if (nextAuthState === previousAuthState) {
    return
  }

  if (nextAuthState.token) {
    persistAuthState(nextAuthState)
  } else {
    clearAuthState()
  }

  previousAuthState = nextAuthState
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
