import type { AppDispatch, RootState } from './index'
import { clearSession, setAuthError, setCredentials, setRememberMe, setStatus } from './authSlice'
import { loginRequest, logoutRequest, refreshRequest } from '@/api/auth'
import { getErrorMessage } from '@/utils/error'

export const login = (payload: { email: string; password: string; rememberMe: boolean }) =>
  async (dispatch: AppDispatch) => {
    dispatch(setAuthError(null))
    dispatch(setStatus('checking'))

    try {
      const data = await loginRequest(payload)

      dispatch(setRememberMe(payload.rememberMe))
      dispatch(
        setCredentials({
          user: data.user,
          accessToken: data.accessToken,
          accessTokenExpiresAt: data.accessTokenExpiresAt,
        }),
      )

      return data
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to sign in')
      dispatch(setAuthError(message))
      dispatch(setStatus('unauthenticated'))
      throw error
    }
  }

export const initializeAuth = () => async (dispatch: AppDispatch) => {
  dispatch(setStatus('checking'))
  dispatch(setAuthError(null))

  try {
    const data = await refreshRequest()

    dispatch(
      setCredentials({
        user: data.user,
        accessToken: data.accessToken,
        accessTokenExpiresAt: data.accessTokenExpiresAt,
      }),
    )

    return data
  } catch (error) {
    dispatch(clearSession())
    return null
  }
}

export const refreshSession = () => async (dispatch: AppDispatch, getState: () => RootState) => {
  try {
    const data = await refreshRequest()

    dispatch(
      setCredentials({
        user: data.user,
        accessToken: data.accessToken,
        accessTokenExpiresAt: data.accessTokenExpiresAt,
      }),
    )

    return data
  } catch (error) {
    dispatch(clearSession())
    throw error
  }
}

export const logout = () => async (dispatch: AppDispatch) => {
  try {
    await logoutRequest()
  } catch (error) {
    // ignore errors during logout, we'll still clear session
  } finally {
    dispatch(clearSession())
  }
}
