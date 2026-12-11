import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

// Pagina una lista de bloques midiendo la altura real de cada uno en un
// contenedor oculto del mismo ancho que el cuerpo de la página.
export function usePaginacion(flujoRef, { altoUtil = 930 } = {}) {
  const paginas = ref([])
  const contenedorMedicion = ref(null)
  let raf = 0
  let timer = 0

  function alturas() {
    const el = contenedorMedicion.value
    if (!el) return []
    return Array.from(el.children).map((hijo) => {
      const cs = getComputedStyle(hijo)
      return hijo.offsetHeight + parseFloat(cs.marginTop || 0) + parseFloat(cs.marginBottom || 0)
    })
  }

  function empaquetar(bloques, hs) {
    const out = []
    let actual = []
    let usado = 0
    let i = 0
    while (i < bloques.length) {
      const b = bloques[i]
      const h = hs[i] ?? 0
      const siguiente = b.keepWithNext && i + 1 < bloques.length ? hs[i + 1] ?? 0 : 0
      const necesario = h + siguiente
      if (actual.length && usado + necesario > altoUtil) {
        out.push(actual)
        actual = []
        usado = 0
      }
      actual.push(b)
      usado += h
      i += 1
    }
    if (actual.length) out.push(actual)
    return out
  }

  function medir() {
    const bloques = flujoRef.value ?? []
    if (!bloques.length) {
      paginas.value = []
      return
    }
    const hs = alturas()
    if (hs.length !== bloques.length) {
      paginas.value = [bloques]
      return
    }
    paginas.value = empaquetar(bloques, hs)
  }

  function programar() {
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    timer = setTimeout(() => {
      raf = requestAnimationFrame(() => nextTick(medir))
    }, 50)
  }

  watch(flujoRef, programar, { flush: 'post' })
  // Una imagen mide cero hasta que carga: hay que volver a repartir cuando llega.
  watch(contenedorMedicion, (el, anterior) => {
    anterior?.removeEventListener('load', programar, true)
    el?.addEventListener('load', programar, true)
  })
  onMounted(() => nextTick(programar))
  onBeforeUnmount(() => {
    contenedorMedicion.value?.removeEventListener('load', programar, true)
    clearTimeout(timer)
    cancelAnimationFrame(raf)
  })

  return { paginas, contenedorMedicion, medir: programar }
}
