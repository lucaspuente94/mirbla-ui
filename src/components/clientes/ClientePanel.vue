<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import {
  apiCrearCliente, apiActualizarCliente, apiDeshabilitarCliente,
  apiListarContactos, apiCrearContacto, apiActualizarContacto, apiEliminarContacto,
} from '@/api/admin'
import {
  CONDICIONES_IVA, PROVINCIAS, clienteVacio, contactoVacio, formatearCuit, cuitValido, emailValido,
} from '@/domain/clientes'
import type { Cliente, ClienteDatos, Contacto, ContactoDatos } from '@/types'

const props = defineProps<{
  abierto: boolean
  cliente?: Cliente | null
  razonSocialInicial?: string
  puedeDarDeBaja?: boolean
}>()

const emit = defineEmits<{
  cerrar: []
  guardado: [cliente: Cliente, contactos: Contacto[]]
  baja: [id: number]
}>()

interface FilaContacto extends ContactoDatos { clave: number; id?: number }

const datos = reactive<ClienteDatos>(clienteVacio())
const personas = ref<FilaContacto[]>([])
const personasGuardadas = ref<Contacto[]>([])
const cargandoPersonas = ref(false)
const guardando = ref(false)
const confirmandoBaja = ref(false)
const error = ref('')
const intentoGuardar = ref(false)
const panel = ref<HTMLElement | null>(null)
const campoRazonSocial = ref<HTMLInputElement | null>(null)
let abridor: HTMLElement | null = null
let siguienteClave = 0

const esAlta = computed(() => !props.cliente)

const errores = computed(() => ({
  razonSocial: datos.razonSocial.trim() ? '' : 'La razón social es obligatoria.',
  cuit: !datos.cuit || cuitValido(datos.cuit) ? '' : 'El CUIT no es válido: revisá los 11 dígitos.',
  email: !datos.email || emailValido(datos.email) ? '' : 'El email no tiene un formato válido.',
  personas: personas.value.some((p) => !p.nombre.trim() && (p.cargo || p.email || p.telefono))
    ? 'Cada persona de contacto necesita un nombre.'
    : personas.value.some((p) => p.email && !emailValido(p.email)) ? 'Hay un email de contacto con formato inválido.' : '',
}))
const hayErrores = computed(() => Object.values(errores.value).some(Boolean))

function fila(c?: Contacto): FilaContacto {
  return {
    clave: siguienteClave++, id: c?.id,
    nombre: c?.nombre ?? '', cargo: c?.cargo ?? '', email: c?.email ?? '', telefono: c?.telefono ?? '',
  }
}

async function preparar() {
  const c = props.cliente
  Object.assign(datos, clienteVacio(props.razonSocialInicial ?? ''), c ? {
    razonSocial: c.razonSocial, cuit: c.cuit ?? '', condicionIva: c.condicionIva ?? null,
    email: c.email ?? '', telefono: c.telefono ?? '', sitioWeb: c.sitioWeb ?? '',
    direccion: c.direccion ?? '', ciudad: c.ciudad ?? '', provincia: c.provincia ?? '',
    pais: c.pais ?? '', observaciones: c.observaciones ?? '',
  } : {})
  error.value = ''
  intentoGuardar.value = false
  confirmandoBaja.value = false
  personasGuardadas.value = []
  personas.value = c ? [] : [fila()]
  if (!c) return
  cargandoPersonas.value = true
  try {
    personasGuardadas.value = (await apiListarContactos(c.id)).data
    personas.value = personasGuardadas.value.map(fila)
  } catch {
    error.value = 'No se pudieron cargar las personas de contacto.'
  } finally {
    cargandoPersonas.value = false
  }
}

watch(() => props.abierto, async (abierto) => {
  if (abierto) {
    abridor = document.activeElement as HTMLElement | null
    document.addEventListener('keydown', alTeclear)
    preparar()
    await nextTick()
    campoRazonSocial.value?.focus()
  } else {
    document.removeEventListener('keydown', alTeclear)
    abridor?.focus?.()
  }
})
onBeforeUnmount(() => document.removeEventListener('keydown', alTeclear))

function alTeclear(e: KeyboardEvent) {
  if (e.key === 'Escape') return cerrar()
  if (e.key !== 'Tab' || !panel.value) return
  const enfocables = panel.value.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, textarea')
  const primero = enfocables[0]
  const ultimo = enfocables[enfocables.length - 1]
  if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus() }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus() }
}

function cerrar() {
  if (!guardando.value) emit('cerrar')
}

function limpio(texto?: string | null) {
  return texto?.trim() || null
}

function cambio(p: FilaContacto) {
  const antes = personasGuardadas.value.find((g) => g.id === p.id)
  return !antes || limpio(antes.nombre) !== limpio(p.nombre) || limpio(antes.cargo) !== limpio(p.cargo)
    || limpio(antes.email) !== limpio(p.email) || limpio(antes.telefono) !== limpio(p.telefono)
}

async function guardarPersonas(clienteId: number) {
  const vigentes = personas.value.filter((p) => p.nombre.trim())
  const quitadas = personasGuardadas.value.filter((g) => !vigentes.some((p) => p.id === g.id))
  await Promise.all(quitadas.map((g) => apiEliminarContacto(clienteId, g.id)))
  const resultado: Contacto[] = []
  for (const p of vigentes) {
    const payload = { nombre: p.nombre.trim(), cargo: limpio(p.cargo), email: limpio(p.email), telefono: limpio(p.telefono) }
    if (!p.id) resultado.push((await apiCrearContacto(clienteId, payload)).data)
    else if (cambio(p)) resultado.push((await apiActualizarContacto(clienteId, p.id, payload)).data)
    else resultado.push(personasGuardadas.value.find((g) => g.id === p.id)!)
  }
  return resultado
}

function mensajeDe(e: unknown, porDefecto: string) {
  return (e as { response?: { data?: { error?: string } } }).response?.data?.error ?? porDefecto
}

async function guardar() {
  intentoGuardar.value = true
  if (hayErrores.value || guardando.value) return
  guardando.value = true
  error.value = ''
  const payload: ClienteDatos = {
    razonSocial: datos.razonSocial.trim(), cuit: limpio(datos.cuit), condicionIva: datos.condicionIva || null,
    email: limpio(datos.email), telefono: limpio(datos.telefono), sitioWeb: limpio(datos.sitioWeb),
    direccion: limpio(datos.direccion), ciudad: limpio(datos.ciudad), provincia: limpio(datos.provincia),
    pais: limpio(datos.pais), observaciones: limpio(datos.observaciones),
  }
  let guardado: Cliente
  try {
    guardado = props.cliente
      ? (await apiActualizarCliente(props.cliente.id, payload)).data
      : (await apiCrearCliente(payload)).data
  } catch (e) {
    error.value = mensajeDe(e, 'No se pudo guardar el cliente.')
    guardando.value = false
    return
  }
  try {
    emit('guardado', guardado, await guardarPersonas(guardado.id))
  } catch (e) {
    // El cliente ya existe: se avisa igual para que la pantalla lo muestre y no se cree dos veces.
    emit('guardado', guardado, [])
    alert(mensajeDe(e, 'El cliente se guardó, pero no todas las personas de contacto. Abrí la ficha para revisarlas.'))
  } finally {
    guardando.value = false
  }
}

async function darDeBaja() {
  if (!props.cliente) return
  guardando.value = true
  error.value = ''
  try {
    await apiDeshabilitarCliente(props.cliente.id)
    emit('baja', props.cliente.id)
  } catch (e) {
    error.value = mensajeDe(e, 'No se pudo dar de baja el cliente.')
  } finally {
    guardando.value = false
    confirmandoBaja.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="velo">
      <div v-if="abierto" class="velo" @click="cerrar" />
    </Transition>
    <Transition name="panel">
      <aside v-if="abierto" ref="panel" class="panel" role="dialog" aria-modal="true" aria-labelledby="cliente-panel-titulo">
        <header class="cab">
          <div>
            <p class="eyebrow">{{ esAlta ? 'Alta de cliente' : 'Ficha de cliente' }}</p>
            <h2 id="cliente-panel-titulo" class="titulo">{{ esAlta ? 'Nuevo cliente' : cliente!.razonSocial }}</h2>
          </div>
          <button class="cerrar" aria-label="Cerrar" @click="cerrar">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </header>

        <form class="cuerpo" novalidate @submit.prevent="guardar">
          <fieldset class="grupo">
            <legend class="grupo-titulo">Empresa</legend>
            <label class="campo campo--ancho">
              <span class="rotulo">Razón social <span class="oblig">*</span></span>
              <input ref="campoRazonSocial" v-model="datos.razonSocial" type="text" class="field-input" maxlength="200" placeholder="Empresa S.A." :aria-invalid="intentoGuardar && !!errores.razonSocial" />
              <span v-if="intentoGuardar && errores.razonSocial" class="falla">{{ errores.razonSocial }}</span>
            </label>
            <label class="campo">
              <span class="rotulo">CUIT</span>
              <input :value="datos.cuit" type="text" inputmode="numeric" class="field-input field-input--mono" placeholder="30-12345678-9" :aria-invalid="!!datos.cuit && !!errores.cuit && intentoGuardar" @input="datos.cuit = formatearCuit(($event.target as HTMLInputElement).value)" />
              <span v-if="intentoGuardar && errores.cuit" class="falla">{{ errores.cuit }}</span>
            </label>
            <label class="campo">
              <span class="rotulo">Condición frente al IVA</span>
              <select v-model="datos.condicionIva" class="field-input">
                <option :value="null">Sin especificar</option>
                <option v-for="c in CONDICIONES_IVA" :key="c.valor" :value="c.valor">{{ c.nombre }}</option>
              </select>
            </label>
          </fieldset>

          <fieldset class="grupo">
            <legend class="grupo-titulo">Datos generales</legend>
            <label class="campo">
              <span class="rotulo">Email</span>
              <input v-model="datos.email" type="email" class="field-input" maxlength="200" placeholder="compras@empresa.com" />
              <span v-if="intentoGuardar && errores.email" class="falla">{{ errores.email }}</span>
            </label>
            <label class="campo">
              <span class="rotulo">Teléfono</span>
              <input v-model="datos.telefono" type="tel" class="field-input" maxlength="50" placeholder="+54 11 5555-5555" />
            </label>
            <label class="campo campo--ancho">
              <span class="rotulo">Sitio web</span>
              <input v-model="datos.sitioWeb" type="text" class="field-input" maxlength="200" placeholder="www.empresa.com" />
            </label>
          </fieldset>

          <fieldset class="grupo">
            <legend class="grupo-titulo">Ubicación</legend>
            <label class="campo campo--ancho">
              <span class="rotulo">Dirección</span>
              <input v-model="datos.direccion" type="text" class="field-input" placeholder="Calle 123, Parque Industrial" />
            </label>
            <label class="campo">
              <span class="rotulo">Ciudad</span>
              <input v-model="datos.ciudad" type="text" class="field-input" maxlength="100" />
            </label>
            <label class="campo">
              <span class="rotulo">Provincia</span>
              <input v-model="datos.provincia" type="text" class="field-input" maxlength="100" list="cliente-provincias" />
              <datalist id="cliente-provincias"><option v-for="p in PROVINCIAS" :key="p" :value="p" /></datalist>
            </label>
            <label class="campo">
              <span class="rotulo">País</span>
              <input v-model="datos.pais" type="text" class="field-input" maxlength="100" />
            </label>
          </fieldset>

          <fieldset class="grupo grupo--lista">
            <legend class="grupo-titulo">Personas de contacto <span class="grupo-pista">se ofrecen como "Atte." al cotizar</span></legend>
            <p v-if="cargandoPersonas" class="pista">Cargando…</p>
            <TransitionGroup v-else name="persona" tag="ul" class="personas">
              <li v-for="(p, i) in personas" :key="p.clave" class="persona">
                <input v-model="p.nombre" type="text" class="field-input" maxlength="150" placeholder="Nombre y apellido" :aria-label="`Nombre del contacto ${i + 1}`" />
                <input v-model="p.cargo" type="text" class="field-input" maxlength="100" placeholder="Cargo o sector" :aria-label="`Cargo del contacto ${i + 1}`" />
                <input v-model="p.email" type="email" class="field-input" maxlength="200" placeholder="Email" :aria-label="`Email del contacto ${i + 1}`" />
                <input v-model="p.telefono" type="tel" class="field-input" maxlength="50" placeholder="Teléfono" :aria-label="`Teléfono del contacto ${i + 1}`" />
                <button type="button" class="quitar" :aria-label="`Quitar contacto ${i + 1}`" @click="personas.splice(i, 1)">
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
                </button>
              </li>
            </TransitionGroup>
            <span v-if="intentoGuardar && errores.personas" class="falla">{{ errores.personas }}</span>
            <button type="button" class="agregar" @click="personas.push(fila())">+ Agregar persona</button>
          </fieldset>

          <fieldset class="grupo">
            <legend class="grupo-titulo">Notas internas <span class="grupo-pista">no se imprimen en la oferta</span></legend>
            <label class="campo campo--ancho">
              <span class="sr-only">Notas internas</span>
              <textarea v-model="datos.observaciones" class="field-input notas" rows="3" placeholder="Condiciones habituales, a quién copiar, particularidades de la planta…" />
            </label>
          </fieldset>
        </form>

        <footer class="pie">
          <Transition name="aviso">
            <p v-if="error" class="error" role="alert">{{ error }}</p>
          </Transition>
          <div class="acciones">
            <template v-if="puedeDarDeBaja && !esAlta">
              <button v-if="!confirmandoBaja" type="button" class="btn btn--link baja" :disabled="guardando" @click="confirmandoBaja = true">Dar de baja</button>
              <span v-else class="confirma">
                ¿Dar de baja? Sus cotizaciones se conservan.
                <button type="button" class="btn btn--link baja" :disabled="guardando" @click="darDeBaja">Sí, dar de baja</button>
                <button type="button" class="btn btn--link" @click="confirmandoBaja = false">No</button>
              </span>
            </template>
            <span class="relleno" />
            <button type="button" class="btn btn--ghost" :disabled="guardando" @click="cerrar">Cancelar</button>
            <button type="button" class="btn btn--primary" :disabled="guardando" @click="guardar">
              {{ guardando ? 'Guardando…' : esAlta ? 'Crear cliente' : 'Guardar cambios' }}
            </button>
          </div>
        </footer>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.velo { position: fixed; inset: 0; z-index: 90; background: rgba(22, 27, 38, 0.38); }
.panel { position: fixed; top: 0; right: 0; bottom: 0; z-index: 91; width: min(600px, 100vw); display: flex; flex-direction: column; background: var(--color-surface); box-shadow: var(--shadow-xl); will-change: transform; }

.cab { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); padding: var(--space-5) var(--space-6) var(--space-4); border-bottom: 1px solid var(--color-neutral-200); }
.titulo { margin-top: 4px; font-size: var(--font-size-xl); font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
.cerrar { display: grid; place-items: center; width: 32px; height: 32px; flex-shrink: 0; border-radius: var(--radius-md); color: var(--color-text-secondary); transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter); }
.cerrar:hover { background: var(--color-neutral-100); color: var(--color-text-primary); }
.cerrar:active { transform: scale(0.95); }
.cerrar svg { width: 16px; height: 16px; }

.cuerpo { flex: 1; overflow-y: auto; padding: var(--space-5) var(--space-6); display: flex; flex-direction: column; gap: var(--space-6); }
.grupo { border: none; display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3) var(--space-4); min-width: 0; }
.grupo--lista { grid-template-columns: 1fr; }
.grupo-titulo { grid-column: 1 / -1; width: 100%; padding-bottom: var(--space-2); margin-bottom: var(--space-3); border-bottom: 1px solid var(--color-neutral-200); font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--color-accent); }
.grupo-pista { margin-left: var(--space-2); font-family: var(--font-family); font-size: var(--font-size-xs); font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--color-text-disabled); }
.campo { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.campo--ancho { grid-column: 1 / -1; }
.rotulo { font-size: var(--font-size-sm); font-weight: 600; }
.oblig { color: var(--color-accent); }
.field-input { width: 100%; }
.field-input[aria-invalid="true"] { border-color: var(--color-error); }
.notas { resize: vertical; min-height: 72px; line-height: 1.5; }
.falla { font-size: var(--font-size-xs); font-weight: 600; color: var(--color-error); }
.pista { font-size: var(--font-size-sm); color: var(--color-text-secondary); }

.personas { display: flex; flex-direction: column; gap: var(--space-2); position: relative; }
.persona { display: grid; grid-template-columns: 1fr 1fr 28px; gap: 6px var(--space-2); align-items: center; padding: var(--space-3); border: 1px solid var(--color-neutral-200); border-radius: var(--radius-md); background: var(--color-neutral-50); }
.persona .field-input { padding: 7px 10px; font-size: var(--font-size-sm); }
.quitar { grid-column: 3; grid-row: 1; display: grid; place-items: center; width: 28px; height: 28px; border-radius: var(--radius-md); color: var(--color-text-disabled); transition: background 200ms ease, color 200ms ease, transform 120ms var(--ease-enter); }
.quitar:hover { background: var(--color-error-light); color: var(--color-error); }
.quitar:active { transform: scale(0.95); }
.quitar svg { width: 14px; height: 14px; }
.agregar { justify-self: start; padding: 6px 2px; font-size: var(--font-size-sm); font-weight: 600; color: var(--color-primary); text-decoration: underline; text-underline-offset: 3px; transition: color 200ms ease; }
.agregar:hover { color: var(--color-accent); }

.pie { padding: var(--space-4) var(--space-6); border-top: 1px solid var(--color-neutral-200); background: var(--color-neutral-50); display: flex; flex-direction: column; gap: var(--space-3); }
.error { padding: var(--space-2) var(--space-3); border-radius: var(--radius-md); background: var(--color-error-light); color: var(--color-error); font-size: var(--font-size-sm); font-weight: 600; }
.acciones { display: flex; align-items: center; gap: var(--space-3); }
.relleno { flex: 1; }
.baja { color: var(--color-error); }
.confirma { font-size: var(--font-size-xs); color: var(--color-text-secondary); }

.velo-enter-active { transition: opacity 300ms ease-out; }
.velo-leave-active { transition: opacity 200ms ease-out; }
.velo-enter-from, .velo-leave-to { opacity: 0; }
.panel-enter-active { transition: transform 500ms var(--ease-drawer); }
.panel-leave-active { transition: transform 280ms var(--ease-drawer); }
.panel-enter-from, .panel-leave-to { transform: translateX(100%); }

.persona-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.persona-leave-active { transition: opacity 140ms ease-out; position: absolute; left: 0; right: 0; }
.persona-move { transition: transform 220ms var(--ease-move); }
.persona-enter-from { opacity: 0; transform: translateY(-6px); }
.persona-leave-to { opacity: 0; }
.aviso-enter-active { transition: opacity 220ms var(--ease-enter), transform 220ms var(--ease-enter); }
.aviso-leave-active { transition: opacity 120ms ease-out; }
.aviso-enter-from { opacity: 0; transform: translateY(4px); }
.aviso-leave-to { opacity: 0; }

@media (max-width: 560px) {
  .grupo { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .panel-enter-from, .panel-leave-to, .persona-enter-from, .aviso-enter-from { transform: none; }
  .panel-enter-active, .panel-leave-active { transition: opacity 150ms ease-out; }
  .panel-enter-from, .panel-leave-to { opacity: 0; }
}
</style>
