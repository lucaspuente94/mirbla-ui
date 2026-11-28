import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'

export function useSesion() {
  const authStore = useAuthStore()
  const usuario = computed(() => authStore.usuario)
  return { usuario }
}
