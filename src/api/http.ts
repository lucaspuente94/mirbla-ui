// ============================================================
// Cliente HTTP con interceptores de autenticación
// ============================================================

import axios from 'axios'

const http = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL ?? '') + '/api/v1',
  timeout: 30_000,
})

// ── Interceptor de request: adjunta el access token ────────
http.interceptors.request.use((config) => {
  // Importación dinámica para evitar dependencia circular con el store.
  // El store de auth guarda el token en localStorage.
  const raw = localStorage.getItem('mirbla-auth')
  if (raw) {
    try {
      const { accessToken } = JSON.parse(raw)
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`
      }
    } catch {
      // JSON inválido, ignorar
    }
  }
  return config
})

// ── Interceptor de response: maneja 401 con refresh ────────
let isRefreshing = false
let failedQueue: Array<{
  resolve: (value: unknown) => void
  reject: (reason?: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  failedQueue = []
}

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Solo intentar refresh en errores 401 que no sean del propio endpoint de auth
    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      originalRequest.url?.includes('/auth/')
    ) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      })
        .then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return http(originalRequest)
        })
        .catch((err) => Promise.reject(err))
    }

    originalRequest._retry = true
    isRefreshing = true

    const raw = localStorage.getItem('mirbla-auth')
    const refreshToken = raw ? JSON.parse(raw).refreshToken : null

    if (!refreshToken) {
      isRefreshing = false
      redirectToLogin()
      return Promise.reject(error)
    }

    try {
      const { data } = await http.post('/auth/refresh', { refreshToken })
      const stored = raw ? JSON.parse(raw) : {}
      stored.accessToken = data.accessToken
      stored.refreshToken = data.refreshToken
      localStorage.setItem('mirbla-auth', JSON.stringify(stored))

      http.defaults.headers.common.Authorization = `Bearer ${data.accessToken}`
      processQueue(null, data.accessToken)
      originalRequest.headers.Authorization = `Bearer ${data.accessToken}`
      return http(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      localStorage.removeItem('mirbla-auth')
      redirectToLogin()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

function redirectToLogin() {
  if (window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

export function resolveDownloadUrl(relativeUrl: string): string {
  const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
  return base + relativeUrl
}

export default http
