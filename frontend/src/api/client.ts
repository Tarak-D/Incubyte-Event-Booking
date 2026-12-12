import axios from 'axios'
import { clearSession, getSession, sessionExpiredEvent } from './session'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const session = getSession()
  if (session) config.headers.Authorization = `Bearer ${session.accessToken}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      getSession() &&
      !error.config?.url?.includes('/api/auth/login')
    ) {
      clearSession()
      window.dispatchEvent(new Event(sessionExpiredEvent))
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const responseData: unknown = error.response?.data
    if (typeof responseData === 'object' && responseData !== null) {
      if ('error' in responseData && typeof responseData.error === 'object' && responseData.error !== null) {
        const apiError = responseData.error
        if ('message' in apiError && typeof apiError.message === 'string') return apiError.message
      }
      if ('detail' in responseData && typeof responseData.detail === 'string') {
        return responseData.detail
      }
    }
    if (!error.response) return 'Cannot reach Eventra right now. Check the API connection and try again.'
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export default api
