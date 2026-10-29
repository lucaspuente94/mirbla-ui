<script setup>
import { POSCO_COTIZACION as C } from '@/data/posco-cotizacion.js'
</script>

<template>
  <div class="pdf-doc">

    <!-- ══════════════ PAGE 1 — PORTADA ══════════════ -->
    <div class="pdf-page cover-page">
      <div class="cover-bg">
        <svg viewBox="0 0 794 1123" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <rect width="794" height="1123" fill="#1a2132"/>
          <rect x="480" y="200" width="18" height="600" fill="#232f46" opacity="0.8"/>
          <rect x="520" y="280" width="12" height="520" fill="#232f46" opacity="0.6"/>
          <rect x="560" y="320" width="20" height="480" fill="#232f46" opacity="0.5"/>
          <rect x="600" y="260" width="15" height="540" fill="#1e2a3a" opacity="0.7"/>
          <rect x="640" y="340" width="10" height="460" fill="#232f46" opacity="0.4"/>
          <rect x="680" y="300" width="14" height="500" fill="#232f46" opacity="0.5"/>
          <rect x="720" y="380" width="22" height="420" fill="#1e2a3a" opacity="0.6"/>
          <rect x="460" y="420" width="340" height="6" fill="#2a3550" opacity="0.5"/>
          <rect x="460" y="520" width="300" height="4" fill="#2a3550" opacity="0.4"/>
          <rect x="480" y="600" width="260" height="4" fill="#2a3550" opacity="0.3"/>
          <circle cx="489" cy="200" r="6" fill="#E67E22" opacity="0.7"/>
          <circle cx="489" cy="200" r="14" fill="#E67E22" opacity="0.15"/>
          <circle cx="526" cy="280" r="4" fill="#C0392B" opacity="0.6"/>
          <circle cx="570" cy="320" r="5" fill="#E67E22" opacity="0.5"/>
          <circle cx="608" cy="260" r="4" fill="#C0392B" opacity="0.4"/>
          <rect x="0" y="800" width="794" height="323" fill="#151b28"/>
          <rect x="440" y="795" width="360" height="8" fill="#2a3550" opacity="0.8"/>
          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#151b28" stop-opacity="0.55"/>
            <stop offset="45%" stop-color="#151b28" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="#151b28" stop-opacity="0.97"/>
          </linearGradient>
          <rect width="794" height="1123" fill="url(#cg)"/>
        </svg>
      </div>

      <div class="cover-logo-area">
        <img src="/mirbla-logo.png" alt="Mirbla" class="cover-logo-img" />
        <p class="cover-tagline">ingeniería en dosificación</p>
      </div>

      <div class="cover-main">
        <div class="cover-headline">
          <div>Investigamos,</div>
          <div>desarrollamos,</div>
          <div>innovamos.</div>
        </div>
        <svg class="cover-chevron" viewBox="0 0 28 14" fill="none">
          <path d="M2 2l12 9 12-9" stroke="rgba(255,255,255,0.35)" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      </div>

      <div class="cover-bottom">
        <div class="cover-accent-bar"></div>
        <div class="cover-url">mirbla-sa.com.ar</div>
      </div>
    </div>


    <!-- ══════════════ PAGE 2 — CUERPO 1 ══════════════
         Destinatario · Intro · Condiciones · Item 1a (sin diagrama)
    ══════════════════════════════════════════════════ -->
    <div class="pdf-page content-page">
      <div class="c-topbar"></div>
      <div class="c-header">
        <div class="c-logo">
          <div class="c-logo-pill">
            <img src="/mirbla-logo.png" alt="Mirbla" class="c-logo-img" />
          </div>
          <div class="c-logo-sub">ingeniería en dosificación</div>
        </div>
        <div class="c-date">{{ C.meta.ciudad }}, {{ C.meta.fecha }}</div>
      </div>
      <div class="c-hr"></div>

      <div class="page-body">
        <!-- Destinatario -->
        <div class="recipient">
          <p class="r-company">Señores: <strong>{{ C.meta.cliente }}</strong></p>
          <div class="r-refs">
            <span>Ref. Int.: <strong>{{ C.meta.refInterna }}</strong></span>
            <span>PR: <strong>{{ C.meta.prNumero }}</strong></span>
          </div>
          <p class="r-atte">Atte.: {{ C.meta.contacto }}</p>
        </div>

        <!-- Intro -->
        <div class="intro">
          <p class="intro-sal">De nuestra consideración:</p>
          <p class="intro-txt">{{ C.introParrafo }}</p>
        </div>

        <!-- Condiciones -->
        <div class="section">
          <div class="sec-title">CONDICIONES DE OPERACIÓN</div>
          <ul class="cond-list">
            <li v-for="c in C.condicionesOperacion" :key="c.parametro">
              <span class="red-bullet">•</span>
              <span><strong>{{ c.parametro }}:</strong> {{ c.valor }}</span>
            </li>
          </ul>
        </div>

        <!-- Item 1a — sin diagrama (el diagrama va en pág. 3) -->
        <div class="item">
          <div class="item-title">ITEM 1a – {{ C.items[0].titulo }}</div>
          <p class="item-intro">{{ C.items[0].descripcionIntro }}</p>
          <div v-for="comp in C.items[0].componentes" :key="comp.texto" class="comp-row">
            <span class="comp-num" v-if="comp.tipo === 'numerado'">1.</span>
            <span class="comp-bul" v-else>•</span>
            <span>{{ comp.texto }}</span>
          </div>
          <p class="item-cierre">{{ C.items[0].descripcionCierre }}</p>
        </div>
      </div>

      <div class="c-footer">
        <div class="cf-left">
          <div>Parque Industrial Morón · Valentín Gómez 151 · (B1706FMA) Haedo · Bs. As. Argentina</div>
          <div>54 11 4629 0606/2669 · info@mirbla.com.ar</div>
        </div>
        <div class="cf-right">
          <div class="cf-brand">Mirbla</div>
          <div>mirbla-sa.com.ar</div>
        </div>
      </div>
    </div>


    <!-- ══════════════ PAGE 3 — CUERPO 2 ══════════════
         Diagrama DPC · Item 1b · Item 2 (hasta diagrama SPP)
    ══════════════════════════════════════════════════ -->
    <div class="pdf-page content-page">
      <div class="c-topbar"></div>
      <div class="c-header">
        <div class="c-logo">
          <div class="c-logo-pill">
            <img src="/mirbla-logo.png" alt="Mirbla" class="c-logo-img" />
          </div>
          <div class="c-logo-sub">ingeniería en dosificación</div>
        </div>
        <div class="c-date">{{ C.meta.ciudad }}, {{ C.meta.fecha }}</div>
      </div>
      <div class="c-hr"></div>

      <div class="page-body">
        <!-- Diagrama Sistema DPC (continuación item 1a) -->
        <div class="diagram-box">
          <div class="diagram-caption">Esquema representativo — Sistema DPC Serie</div>
          <svg viewBox="0 0 620 170" fill="none" xmlns="http://www.w3.org/2000/svg" class="diag-svg">
            <polygon points="60,18 118,18 98,65 80,65" stroke="#2C3E50" stroke-width="1.5" fill="#EFF1F5"/>
            <rect x="80" y="65" width="18" height="11" fill="#C8CDD8" stroke="#2C3E50" stroke-width="1.5"/>
            <text x="89" y="10" text-anchor="middle" font-size="8" fill="#6B7385" font-family="sans-serif">TOLVA 60 kg</text>
            <line x1="89" y1="76" x2="89" y2="98" stroke="#C0392B" stroke-width="1.5" stroke-dasharray="3,2"/>
            <polygon points="85,95 93,95 89,101" fill="#C0392B"/>
            <rect x="42" y="101" width="94" height="58" rx="4" fill="#EFF1F5" stroke="#2C3E50" stroke-width="1.5"/>
            <line x1="89" y1="101" x2="89" y2="159" stroke="#9AA1B0" stroke-width="1" stroke-dasharray="2,2"/>
            <line x1="72" y1="133" x2="106" y2="133" stroke="#2C3E50" stroke-width="1.5"/>
            <ellipse cx="89" cy="133" rx="4" ry="4" fill="#2C3E50"/>
            <text x="89" y="170" text-anchor="middle" font-size="7.5" fill="#4A5265" font-family="sans-serif">TK 1000L Inox</text>
            <rect x="128" y="105" width="13" height="7" rx="2" fill="#D4930A" stroke="#A0720C" stroke-width="1"/>
            <text x="134" y="101" text-anchor="middle" font-size="6" fill="#D4930A" font-family="sans-serif">RADAR</text>
            <rect x="156" y="112" width="48" height="33" rx="3" fill="#232B3B" stroke="#353D50" stroke-width="1"/>
            <text x="180" y="127" text-anchor="middle" font-size="8" fill="#fff" font-weight="bold" font-family="sans-serif">PLC</text>
            <circle cx="167" cy="136" r="3" fill="#1A7A4A"/>
            <circle cx="178" cy="136" r="3" fill="#C0392B"/>
            <circle cx="189" cy="136" r="3" fill="#D4930A"/>
            <line x1="212" y1="130" x2="306" y2="130" stroke="#1B6CA8" stroke-width="2"/>
            <text x="259" y="122" text-anchor="middle" font-size="7" fill="#1B6CA8" font-family="sans-serif">Suministro agua</text>
            <rect x="264" y="121" width="13" height="18" rx="2" fill="#E6F0F9" stroke="#1B6CA8" stroke-width="1"/>
            <polygon points="306,120 326,130 306,140" fill="#EFF1F5" stroke="#2C3E50" stroke-width="1.5"/>
            <text x="316" y="155" text-anchor="middle" font-size="7" fill="#6B7385" font-family="sans-serif">Eductor</text>
            <line x1="326" y1="130" x2="430" y2="130" stroke="#2C3E50" stroke-width="2"/>
            <ellipse cx="448" cy="130" rx="21" ry="17" fill="#EFF1F5" stroke="#2C3E50" stroke-width="1.5"/>
            <text x="448" y="127" text-anchor="middle" font-size="6.5" fill="#2C3E50" font-weight="bold" font-family="sans-serif">BOMBA</text>
            <text x="448" y="137" text-anchor="middle" font-size="6" fill="#4A5265" font-family="sans-serif">Tornillo</text>
            <text x="448" y="153" text-anchor="middle" font-size="6.5" fill="#C0392B" font-family="sans-serif">2000 L/h</text>
            <rect x="425" y="85" width="48" height="26" rx="2" fill="#3D5166" stroke="#2F3F52" stroke-width="1"/>
            <text x="449" y="101" text-anchor="middle" font-size="7.5" fill="#fff" font-weight="bold" font-family="sans-serif">VDF</text>
            <line x1="469" y1="130" x2="570" y2="130" stroke="#C0392B" stroke-width="2"/>
            <polygon points="565,125 577,130 565,135" fill="#C0392B"/>
            <text x="522" y="122" text-anchor="middle" font-size="8" fill="#C0392B" font-weight="bold" font-family="sans-serif">Al Proceso</text>
            <rect x="18" y="4" width="586" height="165" rx="5" fill="none" stroke="#E2E5EB" stroke-width="1" stroke-dasharray="4,3"/>
          </svg>
        </div>

        <!-- Item 1b -->
        <div class="item">
          <div class="item-title">ITEM 1b – {{ C.items[1].titulo }}</div>
          <p class="item-intro">{{ C.items[1].descripcionIntro }}</p>
          <p class="item-cierre">{{ C.items[1].descripcionCierre }}</p>
        </div>

        <!-- Item 2 — título + intro + tabla + diagrama SPP -->
        <div class="item">
          <div class="item-title">ITEM 2 – {{ C.items[2].titulo }}</div>
          <p class="item-intro">{{ C.items[2].descripcionIntro }}</p>

          <table class="chars-table">
            <tbody>
              <tr v-for="row in C.items[2].tablaCaracteristicas" :key="row.parametro">
                <td class="ct-param">{{ row.parametro }}</td>
                <td class="ct-val">{{ row.valor }}</td>
              </tr>
            </tbody>
          </table>

          <div class="diagram-box" style="margin-top:10px">
            <div class="diagram-caption">Esquema representativo — Sistema SPP (Solución Madre + Post-dilución)</div>
            <svg viewBox="0 0 620 185" fill="none" xmlns="http://www.w3.org/2000/svg" class="diag-svg">
              <polygon points="58,13 106,13 92,52 72,52" stroke="#2C3E50" stroke-width="1.5" fill="#EFF1F5"/>
              <rect x="72" y="52" width="20" height="10" fill="#C8CDD8" stroke="#2C3E50" stroke-width="1.5"/>
              <text x="82" y="7" text-anchor="middle" font-size="7.5" fill="#6B7385" font-family="sans-serif">TOLVA 60 kg PP</text>
              <polygon points="82,90 100,104 82,118" fill="#EFF1F5" stroke="#2C3E50" stroke-width="1.5"/>
              <text x="93" y="130" text-anchor="middle" font-size="6.5" fill="#6B7385" font-family="sans-serif">Eductor VAC</text>
              <line x1="28" y1="104" x2="82" y2="104" stroke="#1B6CA8" stroke-width="1.5"/>
              <text x="30" y="99" font-size="7" fill="#1B6CA8" font-family="sans-serif">Agua</text>
              <rect x="38" y="97" width="10" height="14" rx="1" fill="#E6F0F9" stroke="#1B6CA8" stroke-width="1"/>
              <rect x="115" y="84" width="78" height="66" rx="4" fill="#E6F0F9" stroke="#1B6CA8" stroke-width="1.5"/>
              <line x1="154" y1="84" x2="154" y2="150" stroke="#7BBAE4" stroke-width="1" stroke-dasharray="3,2"/>
              <line x1="134" y1="84" x2="134" y2="150" stroke="#9AA1B0" stroke-width="0.8" stroke-dasharray="2,2"/>
              <line x1="121" y1="114" x2="147" y2="114" stroke="#2C3E50" stroke-width="1.5"/>
              <ellipse cx="134" cy="114" rx="3" ry="3" fill="#2C3E50"/>
              <text x="134" y="76" text-anchor="middle" font-size="6.5" fill="#1B6CA8" font-family="sans-serif">Prep./Mad.</text>
              <text x="166" y="76" text-anchor="middle" font-size="6.5" fill="#1B6CA8" font-family="sans-serif">Stock</text>
              <text x="154" y="165" text-anchor="middle" font-size="7" fill="#4A5265" font-family="sans-serif">TK Sol. Madre 250L</text>
              <rect x="186" y="87" width="10" height="6" rx="1" fill="#D4930A" stroke="#A0720C" stroke-width="0.8"/>
              <line x1="193" y1="117" x2="272" y2="117" stroke="#2C3E50" stroke-width="1.5"/>
              <rect x="272" y="88" width="83" height="62" rx="3" fill="#FDF3DC" stroke="#D4930A" stroke-width="1.5"/>
              <text x="313" y="108" text-anchor="middle" font-size="7.5" fill="#A0720C" font-weight="bold" font-family="sans-serif">Módulo</text>
              <text x="313" y="119" text-anchor="middle" font-size="7.5" fill="#A0720C" font-weight="bold" font-family="sans-serif">Post-dilución</text>
              <ellipse cx="313" cy="137" rx="13" ry="9" fill="#FFF8E8" stroke="#D4930A" stroke-width="1"/>
              <text x="313" y="140" text-anchor="middle" font-size="5.5" fill="#A0720C" font-family="sans-serif">DOSATRON</text>
              <text x="313" y="162" text-anchor="middle" font-size="6.5" fill="#6B7385" font-family="sans-serif">0.02–0.2 % · 3000 L/h</text>
              <line x1="313" y1="64" x2="313" y2="88" stroke="#1B6CA8" stroke-width="1.5"/>
              <text x="291" y="59" font-size="7" fill="#1B6CA8" font-family="sans-serif">H₂O post-dilución</text>
              <rect x="307" y="66" width="13" height="10" rx="1" fill="#E6F0F9" stroke="#1B6CA8" stroke-width="1"/>
              <line x1="355" y1="120" x2="510" y2="120" stroke="#C0392B" stroke-width="2"/>
              <polygon points="504,115 516,120 504,125" fill="#C0392B"/>
              <text x="434" y="112" text-anchor="middle" font-size="8" fill="#C0392B" font-weight="bold" font-family="sans-serif">Al Proceso</text>
              <text x="434" y="135" text-anchor="middle" font-size="7" fill="#6B7385" font-family="sans-serif">Sol. diluida 0.02–0.2 %</text>
              <rect x="14" y="4" width="588" height="178" rx="5" fill="none" stroke="#E2E5EB" stroke-width="1" stroke-dasharray="4,3"/>
            </svg>
          </div>
        </div>
      </div>

      <div class="c-footer">
        <div class="cf-left">
          <div>Parque Industrial Morón · Valentín Gómez 151 · (B1706FMA) Haedo · Bs. As. Argentina</div>
          <div>54 11 4629 0606/2669 · info@mirbla.com.ar</div>
        </div>
        <div class="cf-right">
          <div class="cf-brand">Mirbla</div>
          <div>mirbla-sa.com.ar</div>
        </div>
      </div>
    </div>


    <!-- ══════════════ PAGE 4 — CUERPO 3 ══════════════
         Item 2 componentes · Notas Aclaratorias · Garantía
    ══════════════════════════════════════════════════ -->
    <div class="pdf-page content-page">
      <div class="c-topbar"></div>
      <div class="c-header">
        <div class="c-logo">
          <div class="c-logo-pill">
            <img src="/mirbla-logo.png" alt="Mirbla" class="c-logo-img" />
          </div>
          <div class="c-logo-sub">ingeniería en dosificación</div>
        </div>
        <div class="c-date">{{ C.meta.ciudad }}, {{ C.meta.fecha }}</div>
      </div>
      <div class="c-hr"></div>

      <div class="page-body">
        <!-- Item 2 — componentes y cierre -->
        <div class="item" style="padding-top: 0">
          <div class="item-title">ITEM 2 – {{ C.items[2].titulo }} <span class="cont-label">(continuación)</span></div>

          <div v-for="comp in C.items[2].componentes" :key="comp.titulo" class="sec-block">
            <div class="sec-block-title">{{ comp.titulo }}</div>
            <ul class="subitem-list">
              <li v-for="sub in comp.subitems" :key="sub">
                <span class="sub-bul">○</span>
                <span>{{ sub }}</span>
              </li>
            </ul>
          </div>

          <p class="item-cierre">{{ C.items[2].descripcionCierre }}</p>
        </div>

        <!-- Notas Aclaratorias -->
        <div class="section" style="margin-top: 20px">
          <div class="sec-title">NOTAS ACLARATORIAS:</div>
          <ol class="notas-list">
            <li v-for="(nota, i) in C.notasAclaratorias" :key="i">{{ nota }}</li>
          </ol>
        </div>

        <!-- Garantía -->
        <div class="garantia">
          <em><strong>Garantía Técnica:</strong> {{ C.garantia }}</em>
        </div>
      </div>

      <div class="c-footer">
        <div class="cf-left">
          <div>Parque Industrial Morón · Valentín Gómez 151 · (B1706FMA) Haedo · Bs. As. Argentina</div>
          <div>54 11 4629 0606/2669 · info@mirbla.com.ar</div>
        </div>
        <div class="cf-right">
          <div class="cf-brand">Mirbla</div>
          <div>mirbla-sa.com.ar</div>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
/* ── Document wrapper ── */
.pdf-doc {
  width: 794px;
  font-family: 'DM Sans', 'Segoe UI', system-ui, sans-serif;
  background: #fff;
  color: #232B3B;
}

/* ── Each page is exactly A4 ── */
.pdf-page {
  width: 794px;
  height: 1123px;
  overflow: hidden;
  position: relative;
  background: #fff;
}

/* ═══════════════════════════════
   PAGE 1 — COVER
═══════════════════════════════ */
.cover-page {
  background: #151b28;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.cover-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
}
.cover-bg svg { width: 100%; height: 100%; }

.cover-logo-area {
  position: relative;
  z-index: 1;
  padding: 42px 50px 0;
}
.cover-logo-img {
  height: 38px;
  width: auto;
  display: block;
}
.cover-tagline {
  font-size: 11.5px;
  color: rgba(255,255,255,0.5);
  letter-spacing: 0.04em;
  margin-top: 4px;
}

.cover-main {
  position: relative;
  z-index: 1;
  padding: 0 50px;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.cover-headline {
  font-size: 56px;
  font-weight: 800;
  color: #fff;
  line-height: 1.12;
  letter-spacing: -0.025em;
}
.cover-chevron {
  width: 28px;
  height: 14px;
  margin-top: 28px;
}

.cover-bottom {
  position: relative;
  z-index: 1;
  padding: 0 50px 46px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.cover-accent-bar {
  height: 3px;
  background: linear-gradient(90deg, #C0392B, #E05A1E, #D4930A);
  border-radius: 2px;
}
.cover-url {
  display: inline-block;
  border: 1.5px solid rgba(255,255,255,0.28);
  color: rgba(255,255,255,0.65);
  font-size: 11.5px;
  padding: 6px 18px;
  border-radius: 999px;
  width: fit-content;
}

/* ═══════════════════════════════
   CONTENT PAGES — shared layout
═══════════════════════════════ */
.content-page {
  display: flex;
  flex-direction: column;
}

.c-topbar {
  height: 5px;
  flex-shrink: 0;
  background: linear-gradient(90deg, #C0392B 0%, #E05A1E 55%, #D4930A 100%);
}

.c-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 52px 14px;
  flex-shrink: 0;
}
.c-logo {
  display: flex;
  align-items: center;
  gap: 8px;
}
.c-logo-pill {
  background: #1e293b;
  border-radius: 4px;
  padding: 4px 10px;
  display: inline-flex;
  align-items: center;
}
.c-logo-img {
  height: 18px;
  width: auto;
  display: block;
}
.c-logo-sub {
  font-size: 8.5px;
  color: #9AA1B0;
  letter-spacing: 0.04em;
  margin-top: 2px;
}
.c-date {
  font-size: 11px;
  color: #6B7385;
  font-weight: 500;
}

.c-hr {
  height: 1px;
  background: linear-gradient(90deg, #C0392B 0%, #E05A1E 25%, #E2E5EB 100%);
  margin: 0 52px 16px;
  flex-shrink: 0;
}

/* Page body grows to fill space between header and footer */
.page-body {
  flex: 1;
  overflow: hidden;
  padding: 0 52px;
  display: flex;
  flex-direction: column;
}

/* Footer always at bottom */
.c-footer {
  flex-shrink: 0;
  border-top: 1px solid #E2E5EB;
  background: #F7F8FA;
  padding: 10px 52px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.cf-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 8.5px;
  color: #9AA1B0;
}
.cf-right {
  text-align: right;
}
.cf-brand {
  font-size: 13px;
  font-weight: 800;
  color: #C0392B;
  letter-spacing: -0.01em;
}
.cf-right > div:last-child {
  font-size: 8.5px;
  color: #9AA1B0;
}

/* ═══════════════════════════════
   CONTENT ELEMENTS
═══════════════════════════════ */

/* Destinatario */
.recipient {
  margin-bottom: 16px;
}
.r-company {
  font-size: 12.5px;
  margin-bottom: 5px;
}
.r-refs {
  font-size: 11.5px;
  color: #4A5265;
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-end;
  margin-bottom: 5px;
}
.r-atte {
  font-size: 12.5px;
}

/* Intro */
.intro {
  margin-bottom: 14px;
}
.intro-sal {
  font-size: 12px;
  margin-bottom: 5px;
}
.intro-txt {
  font-size: 11.5px;
  color: #4A5265;
  line-height: 1.7;
  text-indent: 28px;
}

/* Sections */
.section {
  margin-bottom: 14px;
}
.sec-title {
  font-size: 12px;
  font-weight: 700;
  color: #232B3B;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1.5px solid #232B3B;
  padding-bottom: 3px;
  margin-bottom: 10px;
  display: inline-block;
}

/* Conditions */
.cond-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cond-list li {
  display: flex;
  gap: 7px;
  font-size: 11.5px;
  line-height: 1.55;
  color: #353D50;
}
.red-bullet {
  color: #C0392B;
  font-weight: 700;
  flex-shrink: 0;
}

/* Items */
.item {
  padding-top: 14px;
  margin-bottom: 10px;
}
.item-title {
  font-size: 12.5px;
  font-weight: 700;
  color: #151b28;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  border-bottom: 1px solid #E2E5EB;
  padding-bottom: 4px;
  margin-bottom: 8px;
}
.cont-label {
  font-size: 10px;
  font-weight: 400;
  text-transform: none;
  color: #9AA1B0;
  letter-spacing: 0;
}
.item-intro {
  font-size: 11.5px;
  color: #4A5265;
  line-height: 1.65;
  margin-bottom: 8px;
}
.item-cierre {
  font-size: 11.5px;
  color: #4A5265;
  line-height: 1.65;
  margin-top: 8px;
}

/* Components */
.comp-row {
  display: flex;
  gap: 7px;
  font-size: 11.5px;
  line-height: 1.55;
  color: #353D50;
  margin-bottom: 3px;
}
.comp-num, .comp-bul {
  flex-shrink: 0;
  color: #C0392B;
  font-weight: 700;
  min-width: 12px;
}

/* Chars table */
.chars-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 10px;
  font-size: 11px;
}
.ct-param {
  padding: 6px 10px;
  background: #F7F8FA;
  border: 1px solid #E2E5EB;
  color: #353D50;
  font-weight: 500;
  width: 65%;
}
.ct-val {
  padding: 6px 10px;
  background: #fff;
  border: 1px solid #E2E5EB;
  color: #232B3B;
  font-weight: 700;
}

/* Diagrams */
.diagram-box {
  background: #F7F8FA;
  border: 1px solid #E2E5EB;
  border-radius: 4px;
  padding: 12px 14px;
  margin-bottom: 10px;
}
.diagram-caption {
  font-size: 9px;
  font-weight: 600;
  color: #9AA1B0;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 8px;
}
.diag-svg {
  width: 100%;
  height: auto;
}

/* Sections (item 2 sub-blocks) */
.sec-block {
  margin-bottom: 10px;
}
.sec-block-title {
  font-size: 11.5px;
  font-weight: 700;
  color: #232B3B;
  text-decoration: underline;
  margin-bottom: 5px;
}
.subitem-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-left: 6px;
}
.subitem-list li {
  display: flex;
  gap: 7px;
  font-size: 11px;
  line-height: 1.55;
  color: #4A5265;
}
.sub-bul {
  flex-shrink: 0;
  color: #9AA1B0;
  min-width: 10px;
}

/* Notas */
.notas-list {
  font-size: 11px;
  color: #353D50;
  line-height: 1.6;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* Garantía */
.garantia {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #E2E5EB;
  font-size: 10.5px;
  color: #6B7385;
  line-height: 1.7;
}
</style>
