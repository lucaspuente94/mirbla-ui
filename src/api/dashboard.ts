import http from './http'
import type { Dashboard } from '@/types'

export function apiGetDashboard() {
  return http.get<Dashboard>('/dashboard')
}
