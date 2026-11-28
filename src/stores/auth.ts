// ============================================================
// Store de autenticación — Pinia
// Token almacenado en localStorage con clave 'mirbla-auth'
// NUNCA guardar datos sensibles en la clave visible; aquí solo
// se persiste lo que el interceptor http.ts necesita leer.
// ============================================================

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { apiLogin, apiLogout, apiCambiarPassword } from '@/api/auth'
import type { Usuario, Rol } from '@/types'
import { useCatalogoStore } from '@/stores/catalogo'

const STORAGE_KEY = 'mirbla-auth'

interface PersistedAuth {
  accessToken: string
  refreshToken: string
  usuario: Usuario
}

function loadFromStorage(): PersistedAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveToStorage(data: PersistedAuth) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function clearStorage() {
  localStorage.removeItem(STORAGE_KEY)
}

export const useAuthStore = defineStore('auth', () => {
  const persisted = loadFromStorage()

  const accessToken = ref<string | null>(persisted?.accessToken ?? null)
  const refreshToken = ref<string | null>(persisted?.refreshToken ?? null)
  const usuario = ref<Usuario | null>(persisted?.usuario ?? null)

  const ROL_PRIORIDAD: Record<string, number> = { ADMIN: 4, COMERCIAL: 3, TECNICO: 2, GESTOR: 1 }

  const isAuthenticated = computed(() => Boolean(accessToken.value && usuario.value))
  const roles = computed<Rol[]>(() => usuario.value?.roles ?? [])
  const rol = computed<Rol | null>(() => {
    if (!roles.value.length) return null
    return [...roles.value].sort((a, b) => (ROL_PRIORIDAD[b] ?? 0) - (ROL_PRIORIDAD[a] ?? 0))[0] as Rol
  })
  const esTecnico = computed(() => roles.value.includes('TECNICO'))
  const esComercial = computed(() => roles.value.includes('COMERCIAL'))
  const esAdmin = computed(() => roles.value.includes('ADMIN'))
  const esGestor = computed(() => roles.value.includes('GESTOR'))

  async function login(email: string, password: string) {
    const { data } = await apiLogin(email, password)
    accessToken.value = data.accessToken
    refreshToken.value = data.refreshToken
    usuario.value = {
      id: data.id,
      nombre: data.nombre,
      email,
      roles: (data.roles ?? []) as Rol[],
    }
    saveToStorage({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      usuario: usuario.value,
    })
    useCatalogoStore().cargar()
  }

  async function logout() {
    try {
      await apiLogout(refreshToken.value)
    } catch {
      // ignorar error de red al hacer logout
    } finally {
      accessToken.value = null
      refreshToken.value = null
      usuario.value = null
      clearStorage()
    }
  }

  // Llamado por el interceptor de http.ts cuando recibe un token nuevo
  function setTokens(newAccess: string, newRefresh: string) {
    accessToken.value = newAccess
    refreshToken.value = newRefresh
    if (usuario.value) {
      saveToStorage({
        accessToken: newAccess,
        refreshToken: newRefresh,
        usuario: usuario.value,
      })
    }
  }

  async function cambiarPassword(passwordActual: string, passwordNueva: string) {
    await apiCambiarPassword(passwordActual, passwordNueva)
  }

  return {
    accessToken,
    refreshToken,
    usuario,
    isAuthenticated,
    roles,
    rol,
    esTecnico,
    esComercial,
    esAdmin,
    esGestor,
    login,
    logout,
    setTokens,
    cambiarPassword,
  }
})
