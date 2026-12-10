<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import AppSidebar from '@/components/AppSidebar.vue'
import ClientePanel from '@/components/clientes/ClientePanel.vue'
import { useAuthStore } from '@/stores/auth'
import { apiListarClientes } from '@/api/admin'
import { nombreCondicionIva } from '@/domain/clientes'
import type { Cliente } from '@/types'

const authStore = useAuthStore()

const clientes = ref<Cliente[]>([])
const cargando = ref(true)
const error = ref('')
const busqueda = ref('')
const aviso = ref('')
const panelAbierto = ref(false)
const enFicha = ref<Cliente | null>(null)
let avisoTimer: ReturnType<typeof setTimeout> | undefined

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const filtrados = computed(() => {
  const q = sinAcentos(busqueda.value.trim())
  if (!q) return clientes.value
  const soloDigitos = q.replace(/\D/g, '')
  return clientes.value.filter((c) =>
    [c.razonSocial, c.ciudad, c.provincia, c.email].some((v) => v && sinAcentos(v).includes(q))
    || (soloDigitos.length > 2 && c.cuit?.replace(/\D/g, '').includes(soloDigitos)))
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    clientes.value = (await apiListarClientes()).data
  } catch {
    error.value = 'No se pudo cargar la lista de clientes.'
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)

function abrir(cliente: Cliente | null) {
  enFicha.value = cliente
  panelAbierto.value = true
}

function avisar(texto: string) {
  aviso.value = texto
  clearTimeout(avisoTimer)
  avisoTimer = setTimeout(() => { aviso.value = '' }, 3000)
}

function alGuardar(cliente: Cliente) {
  const existia = clientes.value.some((c) => c.id === cliente.id)
  clientes.value = [...clientes.value.filter((c) => c.id !== cliente.id), cliente]
    .sort((a, b) => a.razonSocial.localeCompare(b.razonSocial, 'es'))
  panelAbierto.value = false
  avisar(existia ? 'Cambios guardados.' : `${cliente.razonSocial} quedó dado de alta.`)
}

function alDarDeBaja(id: number) {
  clientes.value = clientes.value.filter((c) => c.id !== id)
  panelAbierto.value = false
  avisar('Cliente dado de baja.')
}

function ubicacion(c: Cliente) {
  return [c.ciudad, c.provincia].filter(Boolean).join(', ')
}
</script>

<template>
  <div class="layout">
    <AppSidebar />
    <main class="main-content" id="main">
      <header class="page-header">
        <div>
          <h1 class="page-title">Clientes</h1>
          <p class="page-sub">{{ cargando ? 'Cargando…' : clientes.length === 1 ? '1 cliente' : `${clientes.length} clientes` }} · empresas a las que se les cotiza</p>
        </div>
        <div class="page-header-right">
          <input v-model="busqueda" type="search" class="field-input busqueda" placeholder="Buscar por nombre, CUIT o ciudad" aria-label="Buscar clientes" />
          <button class="btn btn--accent" @click="abrir(null)">+ Nuevo cliente</button>
        </div>
      </header>

      <div class="contenido">
        <Transition name="aviso">
          <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>
        </Transition>

        <div v-if="cargando && !clientes.length" class="esqueleto" aria-hidden="true">
          <div v-for="i in 6" :key="i" class="esqueleto-fila" />
        </div>
        <div v-else-if="error" class="estado-vacio" role="alert">
          <p>{{ error }}</p>
          <button class="btn btn--ghost" @click="cargar">Reintentar</button>
        </div>
        <div v-else-if="!filtrados.length" class="estado-vacio">
          <template v-if="busqueda">
            <p>Ningún cliente coincide con "{{ busqueda }}".</p>
            <button class="btn btn--primary" @click="abrir(null)">Dar de alta "{{ busqueda }}"</button>
          </template>
          <template v-else>
            <p>Todavía no hay clientes cargados.</p>
            <button class="btn btn--primary" @click="abrir(null)">Dar de alta el primero</button>
          </template>
        </div>

        <table v-else class="tabla">
          <thead>
            <tr><th>Cliente</th><th>CUIT</th><th>Condición IVA</th><th>Contacto</th></tr>
          </thead>
          <tbody>
            <tr
              v-for="(c, i) in filtrados" :key="c.id" class="fila" :style="{ '--i': i }" tabindex="0"
              :aria-label="`Abrir la ficha de ${c.razonSocial}`" @click="abrir(c)" @keydown.enter="abrir(c)"
            >
              <td>
                <span class="nombre">{{ c.razonSocial }}</span>
                <span v-if="ubicacion(c)" class="sub">{{ ubicacion(c) }}</span>
              </td>
              <td class="mono">{{ c.cuit || '—' }}</td>
              <td>{{ nombreCondicionIva(c.condicionIva) || '—' }}</td>
              <td>
                <span v-if="c.email" class="dato">{{ c.email }}</span>
                <span v-if="c.telefono" class="sub">{{ c.telefono }}</span>
                <span v-if="!c.email && !c.telefono" class="falta">Sin datos de contacto</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <ClientePanel
        :abierto="panelAbierto" :cliente="enFicha" :razon-social-inicial="enFicha ? '' : busqueda.trim()"
        :puede-dar-de-baja="authStore.esAdmin"
        @cerrar="panelAbierto = false" @guardado="alGuardar" @baja="alDarDeBaja"
      />
    </main>
  </div>
</template>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-4); padding: var(--space-5) var(--space-8) var(--space-4); background: var(--color-surface); border-bottom: 1px solid var(--color-neutral-200); flex-shrink: 0; }
.page-header-right { display: flex; gap: var(--space-3); align-items: center; }
.page-title { font-size: var(--font-size-xl); font-weight: 700; }
.page-sub { margin-top: 2px; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.busqueda { width: 300px; font-size: var(--font-size-sm); padding: 8px 12px; }

.contenido { flex: 1; overflow-y: auto; padding: var(--space-6) var(--space-8); }
.aviso { margin-bottom: var(--space-4); padding: var(--space-3) var(--space-4); border-radius: var(--radius-md); background: var(--color-success-light); color: var(--color-success); font-size: var(--font-size-sm); font-weight: 600; }
.estado-vacio { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-12); color: var(--color-text-secondary); text-align: center; }
.esqueleto { display: flex; flex-direction: column; gap: 8px; }
.esqueleto-fila { height: 58px; border-radius: var(--radius-md); background: var(--color-neutral-100); animation: latir 1.2s ease-in-out infinite; }

.tabla { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.tabla th { text-align: left; padding: 10px 16px; font-size: var(--font-size-xs); font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--color-text-disabled); background: var(--color-neutral-50); border-bottom: 1px solid var(--color-neutral-200); }
.tabla td { padding: 12px 16px; font-size: var(--font-size-sm); border-bottom: 1px solid var(--color-neutral-100); vertical-align: middle; transition: background 200ms ease; }
.tabla tr:last-child td { border-bottom: none; }
.fila { cursor: pointer; animation: entrar 240ms var(--ease-enter) backwards; animation-delay: calc(min(var(--i), 10) * 25ms); }
.fila:hover td, .fila:focus-visible td { background: var(--color-neutral-50); }
.fila:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px; }
.nombre { display: block; font-weight: 600; }
.dato { display: block; }
.sub { display: block; font-size: var(--font-size-xs); color: var(--color-text-secondary); }
.falta { font-size: var(--font-size-xs); color: var(--color-text-disabled); }
.mono { font-family: var(--font-mono); white-space: nowrap; }

@keyframes entrar { from { opacity: 0; transform: translateY(6px); } }
@keyframes latir { 50% { opacity: 0.5; } }
.aviso-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease-out; }
.aviso-enter-from { opacity: 0; transform: translateY(-6px); }
.aviso-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .fila, .esqueleto-fila { animation: none; }
  .aviso-enter-from { transform: none; }
}
</style>
