<script setup>
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCatalogoStore } from '@/stores/catalogo'

const authStore = useAuthStore()
const catalogoStore = useCatalogoStore()

onMounted(() => {
  if (authStore.isAuthenticated) {
    catalogoStore.cargar()
  }
})
</script>

<template>
  <RouterView />
</template>
