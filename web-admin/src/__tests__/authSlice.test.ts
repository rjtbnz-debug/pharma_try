import { beforeEach, describe, expect, it } from 'vitest'
import { authReducer, logout, setCredentials } from '@/store/authSlice'

describe('authSlice', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('should return the initial state when passed an unknown action', () => {
    const state = authReducer(undefined, { type: 'unknown' })

    expect(state).toEqual({ token: null, user: null })
  })

  it('should handle setCredentials', () => {
    const state = authReducer(
      undefined,
      setCredentials({ token: 'test-token', user: { name: 'Test User', email: 'test@example.com' } }),
    )

    expect(state.token).toBe('test-token')
    expect(state.user).toEqual({ name: 'Test User', email: 'test@example.com' })
  })

  it('should handle logout', () => {
    const authenticatedState = authReducer(
      undefined,
      setCredentials({ token: 'test-token', user: { name: 'Test User', email: 'test@example.com' } }),
    )

    const nextState = authReducer(authenticatedState, logout())

    expect(nextState.token).toBeNull()
    expect(nextState.user).toBeNull()
  })
})
