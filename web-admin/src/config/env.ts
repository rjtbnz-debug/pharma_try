const fallbackApiBaseUrl = ''

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? fallbackApiBaseUrl) as string

export const env = {
  apiBaseUrl,
}

export const getApiBaseUrl = () => env.apiBaseUrl
