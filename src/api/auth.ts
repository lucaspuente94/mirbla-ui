import http from './http'
import type { Usuario } from '@/types'

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  roles: string[]
  nombre: string
  id: number
  email: string
}

export function apiLogin(email: string, password: string) {
  return http.post<LoginResponse>('/auth/login', { email, password })
}

export function apiLogout(refreshToken?: string | null) {
  return http.post('/auth/logout', refreshToken ? { refreshToken } : undefined)
}

export function apiRefresh(refreshToken: string) {
  return http.post<{ accessToken: string; refreshToken: string }>('/auth/refresh', { refreshToken })
}

export function apiCambiarPassword(passwordActual: string, passwordNueva: string) {
  return http.post('/auth/cambiar-password', { passwordActual, passwordNueva })
}
