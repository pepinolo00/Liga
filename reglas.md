# PitchSim — Especificación Maestra (`reglas.md`)

> **Estado:** Borrador v1.0 (reglas base cerradas + diseño del motor avanzado pendiente de confirmación final).
> **Repositorio:** `pepinolo00/Liga` (referencia histórica previa al reemplazo Elo: commit `baa355e`).

---

## 1. Arquitectura y reglas de trabajo (NO romper)

- **5 archivos locales:** `index.html`, `styles.css`, `engine.js`, `graphics.js`, `app.js`.
- **Persistencia:** IndexedDB (sin perder datos al actualizar CSS/JS; usar `?v=N` en `index.html` para evitar caché agresiva de Safari en iOS).
- **Ediciones puntuales:** no reescribir `engine.js` con fórmulas genéricas (queda **prohibido** el Elo por partido). Todo cambio se hace preservando las reglas de este documento.
- **Capas seguras en iOS Safari:** evitar `backdrop-filter: blur()` sobre `#navBackdrop` y contenedores padres de `.nav-pill-wrap` / `.nav-popover` para no bloquear toques ni desenfocar el menú.
- **Versión de UI:** los encabezados y `graphics.js` usan `window.PitchGraphics` para exportar PNGs.

---

## 2. Estética e imágenes PNG (reglas intocables)

- **Tarjetas de partido estilo Apple Sports (INTOCABLE):**
  - Se mantienen ultra limpias: escudos, marcador, estadio, estado/asistencia y lo mínimo indispensable.
  - **Prohibido** recargar las tarjetas exteriores con clima, amarillas, rojas, minutos, atributos o etiquetas de filosofía.
  - Toda la información detallada vive únicamente **dentro del informe al tocar un partido jugado** y en las **tarjetas del perfil de cada club**.
- **Diseño general:** oscuro minimalista iOS, escudos bajo cristal grueso (*thick liquid glass*) y nombres de competiciones configurables.
- **Imágenes descargables (`window.PitchGraphics`):**
  - Resultado individual de partido: **PNG cuadrado 1080×1080 px**.
  - Resultados de jornada completa: **PNG con altura automática**.
  - Tabla de posiciones: **PNG con altura automática**.
- **Nomenclatura de temporadas:**
  - Arranca en **1867-68** (`Temporada 1 · 1867-68`).
  - Encabezados e imágenes: `Temporada X · 1867-68`.
  - Etiquetas compactas: `T1 (1867-68)`.
### Sistema de movimiento y transiciones (sutil tipo iOS)
- **Propiedades permitidas:** únicamente `transform` y `opacity` (sin animar `blur`, sombras ni anchos en iOS Safari).
- **Curvas base (CSS custom properties):**
  - `--ease-ios: cubic-bezier(0.22, 1, 0.36, 1)` — frenado suave para desplazamientos, *fades* y hojas modales.
  - `--ease-ios-spring: cubic-bezier(0.34, 1.18, 0.64, 1)` — asentamiento elástico muy discreto (sin efecto goma).
- **Interacciones:**
  - **Botones / píldoras (`.nav-pill-btn`, `.pill-nav-btn`):** `:active` a `scale(0.94)` (~120 ms) y retorno con `--ease-ios-spring` (~220 ms).
  - **Tarjetas y escudos (`.match-card`, `.club-badge.tappable`):** `:active` a `scale(0.97)` (~120 ms) y retorno con `--ease-ios` (~220 ms).
  - **Menú desplegable (`.nav-popover` + `.nav-backdrop`):** en lugar de `display: none` brusco en `setNavOpen()`, `transform-origin: top right`, entrada desde `scale(0.94) translateY(-6px)` + `opacity: 0` (220 ms `--ease-ios-spring`) y salida en 150 ms `--ease-ios`.
  - **Indicador y check (`.nav-glass-indicator`, `.nav-menu-check`):** deslizamiento con `--ease-ios-spring` y *pop* sutil en el check al activarse.
  - **Pestañas segmentadas (`.seg-btn`):** pastilla deslizante con `--ease-ios-spring`.
  - **Cambio de vistas (`view-slide-left` / `view-slide-right`):** entrada con `--ease-ios` (~240–260 ms) y distancia corta.
  - **Modales y visor (`.modal-sheet`, `.lightbox-glass-slab`):** entrada suave de la hoja (`translateY(20px)` → `0`, ~260 ms) y zoom sutil del bloque de cristal (`scale(0.92)` → `1`, ~240 ms); en `app.js`, espera de ~180 ms al cerrar antes de limpiar `innerHTML`.
- **Accesibilidad:** respetar `@media (prefers-reduced-motion: reduce)` desactivando desplazamientos y dejando solo *fades* rápidos.

---

## 3. Clubes, media y escala

- **Arranque vacío (banco de clubes):** 0 clubes precargados; se requieren **20 clubes** para iniciar la Temporada 1 (se pueden crear más para futuras divisiones).
- **Media inicial fija:** todo club nuevo nace bloqueado en **50.00** (2.5 ★), no editable manualmente.
- **Doble escala sin redondeos:** rango interno **1.00 a 100.00**, sincronizado con **0 a 5 estrellas** (`estrellas = rating / 20`). Nunca redondear decimales ni el relleno de estrellas.
- **Datos del club:** nombre completo, abreviación (3–4 letras en mayúsculas), 2 colores exactos (diagonal de respaldo), escudo (escalado a 384×384), año de fundación, **nombre original permanente**, **ciudad** (solo ciudad), estadio y capacidad, historial de cambios de identidad y récords (primer partido oficial, mayor goleada a favor/en contra, títulos/subcampeonatos y dobletes).

---

## 4. Sistema de valoración y autorregulación (solo al cerrar Liga)

- **La media visible NO cambia partido a partido.** Solo cambia al cerrar cada temporada de Liga.
- **Ajuste anual de Liga (20 clubes, suma cero: +30 / −30 = 0):**
  - 1.º y 2.º: **+5** · 3.º y 4.º: **+4** · 5.º y 6.º: **+3** · 7.º y 8.º: **+2** · 9.º y 10.º: **+1**
  - 11.º y 12.º: **−1** · 13.º y 14.º: **−2** · 15.º y 16.º: **−3** · 17.º y 18.º: **−4** · 19.º y 20.º: **−5**
- **Techo suave en 90, tope duro en 95, piso en 1.00:**
  - Un club puede jugar por encima de 90 (ej. 91 o 94).
  - Cualquier ajuste (anual o calibración de 5 años) se aplica sobre `base = Math.min(rating, 90)`.
  - Nunca se supera **95.00** ni se baja de **1.00**.
- **Tabla oculta y calibración cada 5 años (orden exacto):**
  1. Cerrar tabla final de Liga y desempates.
  2. Aplicar ajuste anual (`+5` a `−5`) usando `base = Math.min(rating, 90)` y sumar el **ajuste nominal** a la tabla oculta de 5 años.
  3. Si es temporada múltiplo de 5, ordenar los 20 equipos de mejor a peor acumulado en **4 bloques fijos de 5 (sin excepciones por signo)**:
     - 1.º–5.º: `−25%` de `|acum|`
     - 6.º–10.º: `−10%` de `|acum|`
     - 11.º–15.º: `+10%` de `|acum|`
     - 16.º–20.º: `+25%` de `|acum|`
     - Aplicado igualmente sobre `base = Math.min(rating, 90)` (piso `1.00`).
     - *Ejemplo validado:* 5 títulos seguidos (`+25` nominal) → resta `6.25` sobre base `90` = **83.75**.
  4. Fijar media resultante como nueva base y reiniciar la tabla oculta a `0`.

---

## 5. Modificadores invisibles oficiales (no alteran media visible ni tabla oculta)

- **Evento de temporada (`±3`):** 50% de probabilidad de activarse cada temporada. Si se activa, cada club del Top 10 anterior tiene 10% independiente de recibir **−3**, y cada club de los últimos 10 tiene 10% independiente de recibir **+3**. Aplica toda esa temporada en Liga y Copa.
- **Prestigio por torneo (`0` a `+5`):** **+1** por cada **5 títulos** del **mismo torneo** (`Math.min(5, Math.floor(titulos / 5))`). Empieza en 5 títulos (0–4: `+0`, 5–9: `+1`, ..., 25+: `+5`).
- **Bono invisible de Copa (aplica la temporada siguiente en todas las competiciones):**
  - Campeón de Copa: **+1.0** (Top 10 de Liga) / **+2.0** (últimos 10 de Liga).
  - Subcampeón de Copa: **+0.5** (Top 10 de Liga) / **+1.0** (últimos 10 de Liga).
- **Localía según llenado del estadio:**
  - 90%–100%: **+3.0**
  - 60%–89%: **+2.5**
  - 45%–59%: **+2.0**
  - <45%: **+1.5**
  - Sede neutral (Final de Copa, Supercopa, desempates neutrales): **0**

---

## 6. Formatos de competición y calendario

### Liga
- 20 clubes, ida y vuelta (**38 jornadas**). Arranca el primer sábado de agosto (`3 de agosto de 1867`).
- **Puntuación actual:** **2 puntos** por victoria, **1** por empate, **0** por derrota (dejar como constantes configurables para posibles cambios futuros).
- **Desempates:** (1) Diferencia de goles, (2) Goles a favor, (3) Puntos en duelos directos, (4) Goles de visitante en duelos directos, (5) Partido de desempate en sede neutral (si define título, descenso o clasificación).
- **Extras:** forma de últimos 5 (verde/gris/rojo), tabla calculable hasta cualquier jornada `J`, tabla histórica por división, palmarés (ranking + ediciones) y preparación para futura 2.ª división (3 descensos).

### Copa (formato FA Cup clásica)
- Eliminación directa a partido único con sorteo abierto antes de cada ronda.
- **Preliminar (8 clubes / 4 cruces, 12 byes a Octavos):** T1 sorteo totalmente al azar; T2+ juegan los últimos 8 de la Liga anterior.
- Siguientes rondas: Octavos (16) → Cuartos (8) → Semifinales (4) → Final (2, sede neutral).
- **Replays infinitos (incluida Final):** sin tiempo extra ni penales; se invierte localía (salvo Final neutral); agendados 3–4 días después.
- **Calendario intercalado:** Preliminar tras J10, Octavos tras J18, Cuartos tras J26, Semis tras J32, Final tras J38.
- **Récords:** dobletes y eliminatoria con más replays.

### Supercopa
- Desde **T2 (1868-69)** a finales de julio en sede neutral.
- Campeón de Liga vs. Campeón de Copa (si hubo doblete, entra subcampeón de Liga).
- **Replays infinitos** en sede neutral cada 3 días.
- Suma a palmarés, H2H, asistencia y contador de replays; **no** afecta valoraciones ni tabla oculta.

### Estadios, afición y clásicos
- **Asistencia:** número y `%` por partido según posición/racha, cartel, clásicos, derbi de ciudad, fase/replay de Copa y variación.
- **Ampliación automática:** tras 5 temporadas seguidas superando **95%** de ocupación media como local (Liga y Copa), crece **+20%** (mínimo +500, redondeado a centenas), tope **95,000**. Se reinicia racha y se registra en historial.
- **Clásicos:** manuales, derbis de ciudad y orgánicos automáticos (finales de Copa repetidas / repartirse 1.º y 2.º en Liga).

---

## 7. Motor avanzado de simulación (dirección aprobada)

> Todos los parámetros vivirán en un bloque `ENGINE_CONFIG` en `engine.js`. Ninguna variable altera la media visible ni la tabla oculta de 5 años.

1. **Dixon-Coles** como núcleo matemático para marcadores y correlación dinámica (`ρ`) en marcadores bajos (`0-0`, `1-0`, `0-1`, `1-1`).
2. **Naturalezas / Filosofías dinámicas (tipo Pokémon):** atributos invisibles de suma cero que evolucionan según el historial real de los últimos 3–5 años (ej. *Aguerrida*, *Muro/Rocosa*, *Férrea*, *Punzo/Contragolpe*, *Equilibrada*).
3. **Perfiles de consistencia (desde T10):** se recopilan datos desde T1 y se activan/muestran al llegar a la Temporada 10 (arranque explosivo vs. cierre fuerte, regularidad/varianza, carácter liguero vs. copero).
4. **Racha ponderada + casa/visita (desde T1):** últimos 5 partidos ponderados y split local/visitante con tope suave **`±1.50`**.
5. **Presión de tabla:** miedo a `−4/−5` (y futuro descenso mediante variable genérica `dangerZone`), complacencia del líder con ventaja amplia, tensión de clásicos y finales.
6. **Clásicos, derbis y memoria H2H:** ajuste psicológico y de tensión/varianza por historial reciente (*bestia negra*).
7. **Atmósfera dual por llenado + clima/cancha por fecha:** calor de la caldera vs. cancha fría, y clima estacional (barro/lluvia en invierno vs. cancha seca en agosto/mayo).
8. **Algoritmo de "Épocas de la Liga":** baja probabilidad anual (~5% por temporada sin época activa) de iniciar una era que da ventaja invisible a un estilo de juego en Liga, Copa y Supercopa, con ruleta encadenada de duración (p. ej. 33% del evento para 3 años y probabilidad decreciente para 4, 5, 6, 7+ años).
9. **Desgaste por calendario y replays:** basado en `diasDescanso` entre partidos oficiales (modular ON/OFF).
10. **Tarjeta de incidencias (sin guion en vivo):** se generan amarillas, expulsiones y minutos de goles/tarjetas ligados a tensión, clásicos, clima y agresividad. Se muestran únicamente dentro del informe del partido jugado.
11. **Medidor de afición en el perfil del club:** **Fidelidad** (`0–100`) + **Temperamento** (calmada ↔ agresiva/hostil), con impacto en estabilidad de localía y disciplina.

---

## 8. Pendientes por confirmar antes de programar `engine.js`

- [ ] Aprobar/ajustar los **6 atributos evolutivos** del perfil (propuesta: *Ofensiva, Defensa, Ritmo/Vértigo, Agresividad, Juego aéreo/Balón parado, Temple*, escala `0–100` iniciando en `50`).
- [ ] Aprobar lista definitiva y nombres de **Naturalezas / Filosofías** y sus umbrales de activación.
- [ ] Aprobar tabla exacta de duraciones y estilos de **Épocas de la Liga**.
- [ ] Definir si la **Supercopa** también otorga prestigio (`+1` cada 5 títulos) o no otorga prestigio.
- [ ] Definir si el **desgaste por calendario** inicia `ON` o `OFF` por defecto en `ENGINE_CONFIG`.
- [ ] Confirmar si usamos **vidrio ahumado CSS + borde especular** (seguro en iOS Safari) en los elementos flotantes de la UI.