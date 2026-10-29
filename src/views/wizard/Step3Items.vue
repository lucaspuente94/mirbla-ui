<script setup>
import { shallowRef, computed } from 'vue'
import { useWizard } from '@/composables/useWizard.js'
import { CATALOGO } from '@/data/cotizaciones.js'

const { form, nextStep, prevStep } = useWizard()

const catalogSearch = shallowRef('')

const filteredCatalog = computed(() => {
  if (!catalogSearch.value.trim()) return CATALOGO
  const q = catalogSearch.value.toLowerCase()
  return CATALOGO.filter(
    (p) =>
      p.nombre.toLowerCase().includes(q) ||
      p.tipo.toLowerCase().includes(q)
  )
})

function isAdded(productId) {
  return form.items.some((i) => i.catalogId === productId)
}

function addProduct(product) {
  if (isAdded(product.id)) return
  form.items.push({
    id: Date.now(),
    catalogId: product.id,
    numero: form.items.length + 1,
    titulo: product.nombre,
    tipo: product.tipo,
    descripcion: product.descripcion,
  })
}

function removeItem(id) {
  const idx = form.items.findIndex((i) => i.id === id)
  if (idx !== -1) {
    form.items.splice(idx, 1)
    // Renumber
    form.items.forEach((item, i) => { item.numero = i + 1 })
  }
}

function moveUp(index) {
  if (index === 0) return
  const arr = form.items
  ;[arr[index - 1], arr[index]] = [arr[index], arr[index - 1]]
  arr.forEach((item, i) => { item.numero = i + 1 })
}

function moveDown(index) {
  const arr = form.items
  if (index === arr.length - 1) return
  ;[arr[index], arr[index + 1]] = [arr[index + 1], arr[index]]
  arr.forEach((item, i) => { item.numero = i + 1 })
}
</script>

<template>
  <div class="step-container">
    <div class="step-body">
      <!-- Left panel: items list -->
      <section class="panel-items" aria-label="Ítems de la cotización">
        <header class="panel-header">
          <div class="panel-header-text">
            <h2 class="panel-title">Ítems de la cotización</h2>
            <p class="panel-subtitle">Arrastrá para reordenar</p>
          </div>
          <span class="items-count" aria-live="polite">
            {{ form.items.length }} {{ form.items.length === 1 ? 'ítem' : 'ítems' }}
          </span>
        </header>

        <!-- Empty state -->
        <div v-if="form.items.length === 0" class="items-empty">
          <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="12" y="8" width="40" height="48" rx="4" stroke="currentColor" stroke-width="2"/>
            <path d="M20 22h24M20 30h20M20 38h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M48 48l8 8" stroke="var(--color-primary)" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="44" cy="44" r="10" stroke="var(--color-primary)" stroke-width="2"/>
            <path d="M40 44h8M44 40v8" stroke="var(--color-primary)" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <p>Aún no hay ítems.</p>
          <p class="items-empty-hint">Buscá y agregá productos desde el catálogo.</p>
        </div>

        <!-- Items list -->
        <TransitionGroup v-else tag="ul" name="item-list" class="items-list">
          <li v-for="(item, index) in form.items" :key="item.id" class="item-card">
            <div class="item-number" aria-hidden="true">{{ item.numero }}</div>
            <div class="item-body">
              <span class="item-titulo">{{ item.titulo }}</span>
              <span class="item-tipo">{{ item.tipo }}</span>
              <p class="item-desc">{{ item.descripcion }}</p>
            </div>
            <div class="item-actions">
              <button
                class="item-btn item-btn--move"
                @click="moveUp(index)"
                :disabled="index === 0"
                :aria-label="`Mover ${item.titulo} arriba`"
                title="Mover arriba"
              >
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M8 12V4M5 7l3-3 3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
              <button
                class="item-btn item-btn--move"
                @click="moveDown(index)"
                :disabled="index === form.items.length - 1"
                :aria-label="`Mover ${item.titulo} abajo`"
                title="Mover abajo"
              >
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M8 4v8M5 9l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
              <button
                class="item-btn item-btn--delete"
                @click="removeItem(item.id)"
                :aria-label="`Eliminar ${item.titulo}`"
                title="Eliminar"
              >
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3 4h10M6 4V3h4v1M5 4l.5 9h5L11 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
            </div>
          </li>
        </TransitionGroup>
      </section>

      <!-- Right panel: catalog -->
      <aside class="panel-catalog" aria-label="Catálogo de productos">
        <header class="panel-header">
          <h2 class="panel-title">Catálogo</h2>
          <p class="panel-subtitle">Buscá y agregá productos</p>
        </header>

        <div class="catalog-search-wrapper">
          <svg class="catalog-search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="5" stroke="currentColor" stroke-width="1.5"/>
            <path d="M15 15l-3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          <input
            v-model="catalogSearch"
            type="search"
            class="catalog-search"
            placeholder="Buscar en catálogo..."
            aria-label="Buscar productos en catálogo"
          />
        </div>

        <ul class="catalog-list">
          <li v-for="product in filteredCatalog" :key="product.id" class="catalog-item">
            <div class="catalog-info">
              <span class="catalog-nombre">{{ product.nombre }}</span>
              <span class="catalog-tipo">{{ product.tipo }}</span>
              <p class="catalog-desc">{{ product.descripcion }}</p>
            </div>
            <button
              class="catalog-add-btn"
              :class="{ 'catalog-add-btn--added': isAdded(product.id) }"
              @click="addProduct(product)"
              :disabled="isAdded(product.id)"
              :aria-label="`Agregar ${product.nombre}`"
            >
              <svg v-if="!isAdded(product.id)" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
              <svg v-else viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8l3.5 3.5L13 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>{{ isAdded(product.id) ? 'Agregado' : 'Agregar' }}</span>
            </button>
          </li>
        </ul>

        <p v-if="filteredCatalog.length === 0" class="catalog-empty">
          No se encontraron productos para "{{ catalogSearch }}"
        </p>
      </aside>
    </div>

    <footer class="step-footer">
      <button class="btn-prev" @click="prevStep">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M12 16l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Anterior
      </button>
      <button class="btn-next" @click="nextStep">
        Siguiente
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M8 4l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    </footer>
  </div>
</template>

<style scoped>
.step-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.step-body {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
}

/* Left panel */
.panel-items {
  flex: 3;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--color-neutral-200);
  overflow: hidden;
}

/* Right panel */
.panel-catalog {
  flex: 2;
  display: flex;
  flex-direction: column;
  background: var(--color-neutral-50);
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-5) var(--space-6);
  border-bottom: 1px solid var(--color-neutral-200);
  flex-shrink: 0;
  background: var(--color-surface);
}

.panel-title {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--color-text-primary);
}

.panel-subtitle {
  font-size: var(--font-size-xs);
  color: var(--color-text-disabled);
  margin-top: 2px;
}

.items-count {
  font-size: var(--font-size-xs);
  font-weight: 700;
  padding: 3px 10px;
  background: var(--color-primary-light);
  color: var(--color-primary);
  border-radius: var(--radius-full);
}

/* Empty state */
.items-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  color: var(--color-text-disabled);
  padding: var(--space-12);
}

.items-empty svg {
  width: 64px;
  height: 64px;
}

.items-empty p {
  font-size: var(--font-size-md);
  font-weight: 500;
}

.items-empty-hint {
  font-size: var(--font-size-sm);
}

/* Items list */
.items-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.item-card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  background: var(--color-surface);
  border: 1.5px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  padding: var(--space-4) var(--space-4);
  transition: box-shadow var(--transition-fast), border-color var(--transition-fast);
  box-shadow: var(--shadow-sm);
}

.item-card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--color-neutral-300);
}

.item-number {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
  color: #fff;
  font-size: var(--font-size-xs);
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.item-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.item-titulo {
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-text-primary);
}

.item-tipo {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-accent);
}

.item-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  margin-top: 4px;
  line-height: 1.5;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.item-actions {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;
}

.item-btn {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary);
  transition: background var(--transition-fast), color var(--transition-fast);
}

.item-btn:hover:not(:disabled) {
  background: var(--color-neutral-100);
  color: var(--color-text-primary);
}

.item-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.item-btn--delete:hover:not(:disabled) {
  background: var(--color-primary-light);
  color: var(--color-primary);
}

.item-btn svg {
  width: 14px;
  height: 14px;
}

/* List transitions */
.item-list-move,
.item-list-enter-active,
.item-list-leave-active {
  transition: all var(--transition-base);
}

.item-list-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.item-list-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

.item-list-leave-active {
  position: absolute;
  width: calc(100% - 32px);
}

/* Catalog */
.catalog-search-wrapper {
  position: relative;
  padding: var(--space-4) var(--space-4) 0;
  flex-shrink: 0;
}

.catalog-search-icon {
  position: absolute;
  left: calc(var(--space-4) + 12px);
  top: calc(var(--space-4) + 10px);
  width: 16px;
  height: 16px;
  color: var(--color-neutral-400);
  pointer-events: none;
}

.catalog-search {
  width: 100%;
  padding: 9px 12px 9px 36px;
  border: 1.5px solid var(--color-neutral-300);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  background: var(--color-surface);
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.catalog-search:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.catalog-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-3) var(--space-4) var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.catalog-item {
  background: var(--color-surface);
  border: 1.5px solid var(--color-neutral-200);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  transition: box-shadow var(--transition-fast), border-color var(--transition-fast);
}

.catalog-item:hover {
  box-shadow: var(--shadow-sm);
  border-color: var(--color-neutral-300);
}

.catalog-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.catalog-nombre {
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-text-primary);
  line-height: 1.3;
}

.catalog-tipo {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-secondary);
}

.catalog-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.5;
  margin-top: 4px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.catalog-add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: 7px 12px;
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  font-weight: 700;
  transition: all var(--transition-fast);
  background: var(--color-primary);
  color: #fff;
  border: 2px solid var(--color-primary);
}

.catalog-add-btn:hover:not(:disabled) {
  background: var(--color-primary-hover);
  border-color: var(--color-primary-hover);
  transform: translateY(-1px);
}

.catalog-add-btn--added {
  background: var(--color-success-light);
  color: var(--color-success);
  border-color: var(--color-success);
  cursor: default;
}

.catalog-add-btn svg {
  width: 14px;
  height: 14px;
}

.catalog-empty {
  padding: var(--space-8);
  text-align: center;
  color: var(--color-text-disabled);
  font-size: var(--font-size-sm);
}

/* Footer */
.step-footer {
  padding: var(--space-5) var(--space-8);
  background: var(--color-surface);
  border-top: 1px solid var(--color-neutral-200);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

.btn-prev {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 11px 20px;
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  border: 1.5px solid var(--color-neutral-300);
  transition: background var(--transition-fast), border-color var(--transition-fast);
}

.btn-prev:hover {
  background: var(--color-neutral-100);
  border-color: var(--color-neutral-400);
}

.btn-prev svg,
.btn-next svg {
  width: 16px;
  height: 16px;
}

.btn-next {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 11px 24px;
  background: var(--color-primary);
  color: #fff;
  font-size: var(--font-size-sm);
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: background var(--transition-fast), transform var(--transition-fast);
}

.btn-next:hover {
  background: var(--color-primary-hover);
  transform: translateY(-1px);
}
</style>
