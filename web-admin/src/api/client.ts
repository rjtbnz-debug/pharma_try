import axios from 'axios'
import { env } from '@/config/env'
import { store } from '@/store'
import { clearSession, selectAuthToken } from '@/store/authSlice'

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl || undefined,
  withCredentials: true,
})

apiClient.interceptors.request.use((config) => {
  const token = selectAuthToken(store.getState())

  if (token) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    }
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      store.dispatch(clearSession())
    }

    return Promise.reject(error)
  },
)
