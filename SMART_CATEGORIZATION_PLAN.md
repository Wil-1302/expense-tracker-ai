# Plan Técnico: Categorización Inteligente de Gastos

> Análisis profundo de la arquitectura actual + plan de implementación práctico.
> Fecha: 2026-03-12
> Estado: Listo para implementar

---

## 1. Resumen de la Funcionalidad

El sistema observa lo que el usuario escribe en el campo `descripción` de `ExpenseForm.tsx` y sugiere automáticamente la categoría más probable. Si la confianza es suficientemente alta, pre-selecciona la categoría en el formulario. Si el usuario corrige la sugerencia manualmente, el sistema registra ese dato y mejora sus predicciones futuras.

**Resultado visible para el usuario:**
- Escribir "uber" → el selector de categoría cambia automáticamente a "Transporte"
- Un badge discreto indica "✨ Sugerido" junto al selector
- Ignorar o cambiar la sugerencia es siempre posible, sin fricciones

**Resultado invisible:**
- El sistema aprende con cada corrección del usuario
- Todos los datos permanecen en `localStorage`, sin salir del dispositivo

---

## 2. Desafíos Técnicos

### 2.1 Cold Start — el problema principal

Un usuario nuevo tiene cero historial. Un clasificador que dependa exclusivamente del historial personal será inútil hasta que haya datos suficientes. La solución debe funcionar desde el primer gasto, por eso el motor de reglas con diccionario es la **capa obligatoria y permanente**.

### 2.2 El campo `category` está controlado por react-hook-form

`ExpenseForm.tsx` usa `register('category')` con `zodResolver`. Cambiar la categoría programáticamente requiere usar `setValue('category', ...)` del hook de react-hook-form — no basta con manipular el DOM. Detectar cuándo el usuario *manualmente* cambia la categoría (para registrarlo como corrección) también requiere observar el estado del formulario con `watch('category')`.

### 2.3 Detección de correcciones sin romper el formulario

La corrección ocurre cuando:
1. El sistema sugirió una categoría (la aplicó con `setValue`)
2. El usuario cambió el selector a otra categoría diferente

Este flujo implica mantener en estado local cuál fue la sugerencia activa, compararla con el valor actual del formulario y registrar la diferencia solo una vez. Si no se hace bien, se registrarán correcciones fantasma o duplicadas.

### 2.4 Debounce en el campo descripción

No se puede recalcular la sugerencia en cada tecla. El campo descripción debe tener un debounce de ~300ms antes de invocar el motor de categorización. Esto requiere un `useRef` para el timer, no un `useState` (que causaría re-renders innecesarios).

### 2.5 Vocabulario bilingüe

Los usuarios del mercado mexicano escriben en español, inglés y mezcla. "Uber", "Rappi", "Netflix", "gasolina", "recibo de luz", "amazon prime" deben reconocerse. El diccionario debe cubrir ambos idiomas sin pretender ser exhaustivo.

### 2.6 Ambigüedad semántica irresoluble

Algunas descripciones son genuinamente ambiguas:

- `"Amazon"` → ¿Compras (producto físico) o Facturas (Prime/AWS)?
- `"Uber"` → ¿Transporte (viaje) o Comida (Uber Eats)?
- `"OXXO"` → ¿Comida (bebida/snack) o Facturas (pago de servicio)?

Para estos casos, el sistema **no debe forzar una sugerencia** si la confianza es baja. Es mejor no sugerir que sugerir mal y entrenar al usuario a ignorar el sistema.

### 2.7 Acentos, mayúsculas y caracteres especiales

Las descripciones llegan sin normalizar: "WALMART", "Wálmart", "walmart", "wal mart". El motor debe normalizar antes de comparar:
- Convertir a minúsculas
- Quitar acentos (NFD decomposition)
- Colapsar espacios múltiples
- Ignorar caracteres especiales

### 2.8 Errores de localStorage

Siguiendo el patrón de `lib/storage.ts`, toda operación sobre `localStorage` debe estar envuelta en `try/catch` con fallback silencioso. El modelo de categorización es *auxiliar* — si falla, la app debe seguir funcionando normalmente.

---

## 3. Arquitectura Propuesta

### 3.1 Capas del sistema

```
┌─────────────────────────────────────────────┐
│         ExpenseForm.tsx (UI)                │
│  watch('description') → debounce 300ms      │
│  setValue('category', ...) ← sugerencia     │
│  badge visual de confianza                  │
└───────────────┬────────────────┬────────────┘
                │                │
                ▼                ▼
┌───────────────────┐  ┌──────────────────────┐
│  useCategorization │  │   (correcciones)     │
│  .ts (hook)        │  │  recordCorrection()  │
│  - suggestCategory │  └──────────┬───────────┘
│  - recordCorrection│             │
│  - modelStats      │             ▼
└────────┬───────────┘  ┌──────────────────────┐
         │              │ categorizationStorage │
         ▼              │ .ts                  │
┌─────────────────────┐ │ saveModel()          │
│  categorization.ts  │ │ loadModel()          │
│  (lógica pura)      │ │ appendCorrection()   │
│                     │ └──────────────────────┘
│  applyRules()   ──────────► categorizationRules.ts
│  classify()         │       (diccionario estático)
│  trainModel()       │
│  normalizeText()    │
│  extractTokens()    │
└─────────────────────┘
```

### 3.2 Flujo de decisión para sugerir categoría

```
descripción recibida (≥ 3 caracteres, post-debounce)
         │
         ▼
normalizeText() → extractTokens()
         │
         ├─► applyRules(tokens)
         │       └─ buscar en KEYWORD_RULES
         │           ├─ match exacto → confidence 0.90
         │           ├─ match parcial → confidence 0.75
         │           └─ sin match → null
         │
         ├─► classify(model, tokens)   [solo si model.totalDocs ≥ 15]
         │       └─ Naive Bayes multinomial
         │           └─ devuelve scores por categoría
         │
         └─► combinar resultados
                 ├─ solo reglas activas → usar resultado de reglas
                 ├─ solo modelo activo → usar resultado del modelo
                 └─ ambos activos → peso 60% reglas + 40% modelo
                                    (ajustado por totalDocs del modelo)

         ▼
Suggestion { category, confidence, source }
         │
         ├─ confidence ≥ 0.75 → aplicar con setValue() + mostrar badge
         └─ confidence < 0.75 → no aplicar (no interferir)
```

### 3.3 Algoritmo Naive Bayes Multinomial (sin dependencias)

**Estructura del modelo en memoria:**

```typescript
interface NaiveBayesModel {
  version: 1;
  tokenCounts: Record<Category, Record<string, number>>;
  docCounts: Record<Category, number>;
  totalDocs: number;
  updatedAt: string;
}
```

**Entrenamiento incremental** (al recibir una corrección):

```
Para cada token t en la descripción corregida:
  tokenCounts[categoria_correcta][t] += 1
docCounts[categoria_correcta] += 1
totalDocs += 1
```

No requiere reentrenamiento completo. Solo se incrementan contadores.

**Inferencia** (al clasificar una nueva descripción):

```
Para cada categoría c:
  prior = log(docCounts[c] / totalDocs)
  likelihood = 0
  Para cada token t:
    p_t_c = (tokenCounts[c][t] + α) / (Σ_t tokenCounts[c][t] + α * |V|)
    likelihood += log(p_t_c)
  score[c] = prior + likelihood

categoría predicha = argmax(score)
confianza = softmax(scores)[categoría predicha]
```

Donde `α = 1` es el parámetro de suavizado de Laplace (evita probabilidades cero para tokens no vistos).

**Tamaño estimado del modelo serializado:**
- 200 gastos, ~500 tokens únicos → ~50-80 KB en JSON
- Bien dentro de los 5-10 MB disponibles en localStorage

---

## 4. Archivos a Crear o Modificar

### Archivos nuevos

```
lib/
  categorizationRules.ts      ← diccionario de palabras clave (mercado MX)
  categorization.ts           ← motor puro: normalización, reglas, Naive Bayes
  categorizationStorage.ts    ← CRUD de modelo y correcciones en localStorage

hooks/
  useCategorization.ts        ← hook React con debounce y estado reactivo
```

### Archivos modificados

```
lib/
  types.ts                    ← agregar: Suggestion, NaiveBayesModel, Correction

components/
  ExpenseForm.tsx             ← integrar hook + badge visual + detección de correcciones
```

### Archivos que NO se tocan

```
hooks/useExpenses.ts          ← no hay razón para modificarlo
lib/storage.ts                ← solo maneja expenses, no el modelo
lib/constants.ts              ← las categorías no cambian
app/agregar/page.tsx          ← ExpenseForm recibe la misma interfaz Props
app/editar/[id]/page.tsx      ← ídem
```

---

## 5. Flujo de Datos Completo

### 5.1 Al cargar la app

```
useCategorization() monta
  │
  ▼
categorizationStorage.loadModel()
  │
  ├─ localStorage tiene modelo válido → cargarlo en useRef<NaiveBayesModel>
  └─ no hay modelo / corrupto → inicializar modelo vacío (totalDocs = 0)
```

El modelo vive en un `useRef`, no en `useState`. Esto es intencional: actualizar el modelo no debe causar re-renders del formulario. Solo el badge de sugerencia (estado local de `ExpenseForm`) cambia con cada keystroke.

### 5.2 Al escribir en el campo descripción

```
onChange en input 'description'
  │
  ▼
clearTimeout(debounceRef.current)
debounceRef.current = setTimeout(() => {
  │
  ▼
  suggestCategory(description, parsedAmount, modelRef.current)
    │
    ├─ normalizeText(description)
    ├─ extractTokens(normalized)
    ├─ applyRules(tokens)          ← siempre
    ├─ classify(model, tokens)     ← solo si model.totalDocs ≥ 15
    └─ combinar → Suggestion
  │
  ├─ confidence ≥ 0.75
  │     ├─ setValue('category', suggestion.category)
  │     ├─ setActiveSuggestion(suggestion)   ← estado local del form
  │     └─ mostrar badge
  │
  └─ confidence < 0.75
        ├─ setActiveSuggestion(null)
        └─ ocultar badge
}, 300)
```

### 5.3 Cuando el usuario cambia la categoría manualmente

```
watch('category') cambia
  │
  ▼
useEffect detecta cambio
  │
  ├─ activeSuggestion !== null (había sugerencia activa)
  │     └─ currentCategory !== activeSuggestion.category (el usuario cambió)
  │             ├─ recordCorrection(description, currentCategory)
  │             │     ├─ trainModel(model, tokens, currentCategory)
  │             │     ├─ modelRef.current = updatedModel
  │             │     └─ categorizationStorage.saveModel(updatedModel)
  │             └─ setActiveSuggestion(null)  ← evitar doble registro
  │
  └─ activeSuggestion === null → no hacer nada
```

### 5.4 Al editar un gasto existente

En modo edición (`isEditing = true`), el formulario recibe `defaultValues` con una categoría ya asignada. El sistema **no debe sugerir** al montar (podría sobrescribir la categoría existente). Solo debe sugerir si el usuario *modifica* la descripción después de cargar el formulario.

Solución: añadir un flag `isFirstRender` que evita ejecutar la sugerencia en el render inicial cuando `isEditing` es true.

---

## 6. Flujo UX Detallado

### 6.1 Estado visual del selector de categoría

```
┌─────────────────────────────────────────────────┐
│  Categoría                                      │
│  ┌─────────────────────────────────────────┐   │
│  │ 🍽️ Comida                          ▼  │   │
│  └─────────────────────────────────────────┘   │
│  ✨ Sugerido automáticamente · ¿No es correcto? │  ← badge verde (alta confianza)
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│  Categoría                                      │
│  ┌─────────────────────────────────────────┐   │
│  │ 🚗 Transporte                      ▼  │   │
│  └─────────────────────────────────────────┘   │
│  ~ Sugerencia · Puedes cambiarlo                │  ← badge gris (media confianza)
└─────────────────────────────────────────────────┘

[sin badge → baja confianza o sin datos suficientes]
```

### 6.2 Interacciones

| Acción del usuario | Respuesta del sistema |
|---|---|
| Escribe "uber" | → Auto-selecciona Transporte, badge verde |
| Escribe "uber eats" (después de "uber") | → Cambia a Comida, badge verde |
| Borra el campo | → Elimina badge, no cambia la categoría actual |
| Cambia categoría manualmente | → Registra corrección, elimina badge |
| Envía el formulario | → Limpia badge; si se detectó corrección ya fue registrada |
| Edita un gasto existente, no toca descripción | → Sin sugerencia (respeta categoría guardada) |
| Edita descripción de gasto existente | → Activa sugerencia como en modo nuevo |

### 6.3 Sin página nueva de configuración

Por ahora, el sistema opera silenciosamente. No hay página de ajustes del modelo. Si en el futuro se quiere agregar, iría en `/configuracion` siguiendo el patrón de páginas existentes.

---

## 7. Validación y Manejo de Errores

### 7.1 Errores de localStorage

Siguiendo el patrón de `lib/storage.ts`:

```typescript
export function loadModel(): NaiveBayesModel {
  if (typeof window === 'undefined') return createEmptyModel();
  try {
    const raw = localStorage.getItem(MODEL_KEY);
    if (!raw) return createEmptyModel();
    const parsed = JSON.parse(raw);
    if (!isValidModel(parsed)) return createEmptyModel();  // type guard
    return parsed;
  } catch {
    return createEmptyModel();
  }
}
```

- `typeof window === 'undefined'` → guard para SSR (Next.js puede ejecutar código en servidor)
- `JSON.parse` puede fallar si el dato está corrupto → `catch` devuelve modelo vacío
- Type guard `isValidModel()` verifica la estructura antes de usar el dato

### 7.2 Errores en el motor de categorización

```typescript
export function suggestCategory(...): Suggestion | null {
  try {
    // lógica de normalización y clasificación
  } catch {
    return null;  // nunca romper el formulario por un error de categorización
  }
}
```

El formulario siempre funciona. La sugerencia es un adorno, no un requisito.

### 7.3 Validación del modelo antes de usar

```typescript
function isValidModel(data: unknown): data is NaiveBayesModel {
  return (
    typeof data === 'object' &&
    data !== null &&
    'version' in data &&
    'tokenCounts' in data &&
    'docCounts' in data &&
    'totalDocs' in data &&
    typeof (data as NaiveBayesModel).totalDocs === 'number'
  );
}
```

### 7.4 Límites para evitar crecimiento sin control

```typescript
const MAX_CORRECTIONS_STORED = 500;   // historial máximo
const MAX_VOCAB_SIZE = 2000;          // tokens máximos en el modelo
```

Si el vocabulario crece más de 2000 tokens, descartar los tokens con frecuencia total más baja (long-tail). Este caso es improbable en uso normal pero protege contra edge cases.

---

## 8. Casos Límite

### 8.1 Descripción demasiado corta

```
"x" | "" | "  " → no sugerir
< 3 caracteres después de normalizar → return null
```

### 8.2 Descripción solo numérica

```
"1234" | "001" | "$ 500" → tokens numéricos ignorados, no sugerir
```

### 8.3 Marcas ambiguas sin contexto suficiente

```
"amazon" → Compras (alta confianza por reglas)
"amazon prime" → Facturas (match de frase compuesta)
"amazon web" → Facturas
→ El diccionario debe tener entradas para frases clave, no solo palabras sueltas
```

### 8.4 El formulario se resetea tras agregar un gasto

En `ExpenseForm.tsx`, tras un submit exitoso en modo nuevo, el formulario se resetea a `category: 'Comida'`. El estado `activeSuggestion` debe resetearse al mismo tiempo para no registrar una corrección fantasma cuando el selector cambia de la categoría sugerida a "Comida" por el reset.

Solución: el `useEffect` que detecta correcciones debe ignorar cambios que ocurren durante el reset. Esto se maneja poniendo `activeSuggestion` a `null` antes de que ocurra el reset (en el `onSubmit` del padre), o detectando que `description` está vacía.

### 8.5 Modo edición al cargar

Al abrir `/editar/[id]`, el formulario recibe `defaultValues` con categoría ya asignada. Si el sistema sugiriera en el mount, podría sobrescribir la categoría existente del usuario. El flag `isEditing` ya existe en las Props del componente — se usa para desactivar la sugerencia inicial.

### 8.6 El usuario corrige rápido antes del debounce

Si el usuario escribe "uber", espera la sugerencia y luego cambia rápido la descripción a "netflix", el debounce anterior puede aún estar en vuelo. El `clearTimeout` al inicio de cada onChange garantiza que solo el último valor dispara la sugerencia.

### 8.7 Categoría sugerida ya era la misma

```
Usuario escribe "uber" → sugerencia: Transporte
El selector YA estaba en Transporte (default o anterior)
→ setValue('category', 'Transporte') no cambia nada visiblemente
→ badge aparece igualmente, corrección no se registra (porque nada cambió)
```

Esto es comportamiento correcto. No hay problema.

### 8.8 localStorage lleno (QuotaExceededError)

```typescript
export function saveModel(model: NaiveBayesModel): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MODEL_KEY, JSON.stringify(model));
  } catch (e) {
    // QuotaExceededError: degradar silenciosamente
    // El modelo en memoria sigue funcionando, solo no persiste
    console.warn('[categorización] No se pudo guardar el modelo:', e);
  }
}
```

---

## 9. Estrategia de Almacenamiento

### 9.1 Claves de localStorage

```typescript
// Existente (no tocar)
'gastos_tracker_v1'

// Nuevas
'gastos_cat_model_v1'        // NaiveBayesModel serializado
'gastos_cat_corrections_v1'  // Correction[] (historial, máx 500)
```

### 9.2 Estructura del modelo persistido

```typescript
interface NaiveBayesModel {
  version: 1;
  tokenCounts: Record<Category, Record<string, number>>;
  // Ejemplo: { Comida: { uber: 3, eats: 2, mcdonalds: 1 }, Transporte: { uber: 5 } }
  docCounts: Record<Category, number>;
  // Ejemplo: { Comida: 12, Transporte: 8, Facturas: 5, ... }
  totalDocs: number;
  updatedAt: string; // ISO date, para diagnóstico
}
```

### 9.3 Estructura de correcciones persistidas

```typescript
interface Correction {
  description: string;        // texto original
  normalizedTokens: string[]; // tokens extraídos
  suggestedCategory: Category;
  correctedCategory: Category;
  timestamp: string;          // ISO date
}
```

Las correcciones se guardan por separado del modelo para permitir:
- Diagnóstico ("¿qué aprendió el sistema?")
- Re-entrenamiento desde cero si el modelo se corrompe
- Futura funcionalidad de exportación

### 9.4 Ciclo de vida del modelo

```
Inicio: modelo vacío (totalDocs = 0)
  │
  ├─ < 15 correcciones → solo reglas activas
  │
  ├─ 15-50 correcciones → reglas (60%) + modelo (40%)
  │
  └─ > 50 correcciones → reglas (40%) + modelo (60%)
     [el modelo gana peso a medida que tiene más datos]
```

Los pesos son configurable como constantes en `categorization.ts`:

```typescript
const MIN_DOCS_FOR_MODEL = 15;
const MODEL_WEIGHT_LOW = 0.40;   // 15-50 docs
const MODEL_WEIGHT_HIGH = 0.60;  // > 50 docs
const THRESHOLD_HIGH_MODEL = 50;
```

---

## 10. Estrategia de Testing

El proyecto no tiene framework de testing configurado (no hay jest, vitest ni archivos `.test.ts`). La verificación se hace con:

### 10.1 Build + lint (gate mínimo obligatorio)

```bash
npm run build   # verificar que compila sin errores TypeScript
npm run lint    # verificar ESLint
```

### 10.2 Pruebas manuales en el navegador (checklist)

**Motor de reglas:**
- [ ] Escribir "uber" → sugerencia Transporte
- [ ] Escribir "netflix" → sugerencia Facturas
- [ ] Escribir "walmart" → sugerencia Comida
- [ ] Escribir "UBER" (mayúsculas) → sugerencia Transporte (normalización funciona)
- [ ] Escribir "ubér" (con acento) → sugerencia Transporte (normalización de acentos)
- [ ] Escribir "x" → sin sugerencia
- [ ] Escribir "asdfqwer" → sin sugerencia (palabra desconocida)
- [ ] Descripción vacía → sin sugerencia, badge desaparece

**Correcciones y aprendizaje:**
- [ ] Sugerencia → cambiar manualmente → en console.log verificar que se registra corrección
- [ ] Abrir DevTools → Application → localStorage → revisar `gastos_cat_model_v1`
- [ ] Después de 15+ correcciones en "amazon" → Facturas, volver a escribir "amazon" → sugerencia cambia hacia Facturas

**Modo edición:**
- [ ] Abrir `/editar/[id]` → la categoría existente NO se sobrescribe al cargar
- [ ] Cambiar la descripción en modo edición → sugerencia sí aparece

**Resiliencia:**
- [ ] Corromper manualmente `gastos_cat_model_v1` en localStorage → recargar → app funciona, modelo se reinicia
- [ ] Eliminar `gastos_cat_model_v1` → funciona con solo reglas

### 10.3 Verificación de tipos TypeScript en `categorization.ts`

Las funciones puras del motor son testables sin browser. Se puede agregar temporalmente un bloque en el módulo:

```typescript
// Solo en desarrollo, eliminar antes de PR
if (process.env.NODE_ENV === 'development') {
  console.assert(normalizeText('UBER') === 'uber');
  console.assert(normalizeText('café') === 'cafe');
  console.assert(extractTokens('uber eats').includes('uber'));
  console.assert(extractTokens('x').length === 0); // token < 2 chars filtrado
}
```

---

## 11. Plan de Implementación Paso a Paso

### Paso 1 — Tipos nuevos en `lib/types.ts`

Agregar al final del archivo existente, sin modificar los tipos actuales:

```typescript
// --- Categorización inteligente ---

export interface Suggestion {
  category: Category;
  confidence: number;       // 0.0 a 1.0
  source: 'rules' | 'model' | 'hybrid';
}

export interface Correction {
  description: string;
  normalizedTokens: string[];
  suggestedCategory: Category;
  correctedCategory: Category;
  timestamp: string;
}

export interface NaiveBayesModel {
  version: 1;
  tokenCounts: Record<Category, Record<string, number>>;
  docCounts: Record<Category, number>;
  totalDocs: number;
  updatedAt: string;
}
```

### Paso 2 — Diccionario de palabras clave: `lib/categorizationRules.ts`

Archivo nuevo. Solo datos, sin lógica. Exporta:

```typescript
export const KEYWORD_RULES: Record<string, Category>
// ~100 entradas cubriendo:
// - Supermercados MX: walmart, soriana, chedraui, costco, comercial mexicana
// - Tiendas de conveniencia: oxxo, 7eleven, six, seven eleven
// - Comida rápida / delivery: mcdonalds, burger king, kfc, dominos, pizza hut,
//   uber eats, rappi, didi food
// - Transporte: uber, didi, cabify, taxi, camion, metro, metrobus, gasolina,
//   pemex, bp, shell
// - Facturas: telmex, telcel, izzi, totalplay, megacable, cfe, conagua,
//   netflix, spotify, hbo, disney, amazon prime, apple, google, microsoft
// - Compras: amazon, mercado libre, liverpool, palacio, zara, h&m, shein,
//   farmacia, farmacias similares, sanborns
// - Entretenimiento: cine, cinepolis, cinemex, teatro, concierto,
//   steam, playstation, xbox, nintendo

export const PHRASE_RULES: Array<{ phrase: string; category: Category }>
// Frases compuestas que tienen prioridad sobre keywords individuales:
// "uber eats" → Comida (tiene prioridad sobre "uber" → Transporte)
// "amazon prime" → Facturas
// "recibo de luz" → Facturas
// "pago de renta" → Facturas
```

### Paso 3 — Motor de categorización: `lib/categorization.ts`

Archivo nuevo. Funciones puras (sin estado, sin efectos secundarios):

```typescript
export function normalizeText(text: string): string
// 1. toLowerCase()
// 2. NFD + eliminar diacríticos
// 3. reemplazar no-alfanuméricos con espacio
// 4. trim() + colapsar espacios

export function extractTokens(normalized: string): string[]
// split en espacios, filtrar tokens < 2 chars, filtrar stopwords

const STOPWORDS = new Set(['de', 'la', 'el', 'en', 'un', 'una', 'con', 'por', 'para', 'al', 'del'])

export function applyRules(tokens: string[], original: string): Suggestion | null
// 1. Primero verificar PHRASE_RULES (frases completas, mayor prioridad)
// 2. Luego verificar KEYWORD_RULES token por token
// 3. Si hay match → confidence 0.90 (frase) o 0.80 (token)
// 4. Sin match → null

export function createEmptyModel(): NaiveBayesModel

export function trainModel(model: NaiveBayesModel, tokens: string[], category: Category): NaiveBayesModel
// Immutable: devuelve nuevo modelo (no muta el existente)
// Incrementa tokenCounts[category][token] y docCounts[category]

export function classify(model: NaiveBayesModel, tokens: string[]): Array<{ category: Category; score: number }>
// Naive Bayes multinomial con Laplace smoothing α=1
// Devuelve scores ordenados de mayor a menor

export function softmaxConfidence(scores: Array<{ category: Category; score: number }>): number
// Convierte log-scores en probabilidad [0,1] para la categoría top

export function suggestCategory(
  description: string,
  model: NaiveBayesModel
): Suggestion | null
// Orquesta: normalize → tokens → rules → model → combinar → return o null si confidence < THRESHOLD
```

### Paso 4 — Storage del modelo: `lib/categorizationStorage.ts`

Archivo nuevo. Misma convención que `lib/storage.ts`:

```typescript
const MODEL_KEY = 'gastos_cat_model_v1';
const CORRECTIONS_KEY = 'gastos_cat_corrections_v1';
const MAX_CORRECTIONS = 500;

export function loadModel(): NaiveBayesModel
export function saveModel(model: NaiveBayesModel): void
export function resetModel(): void

export function loadCorrections(): Correction[]
export function appendCorrection(correction: Correction): void
// Mantiene máximo MAX_CORRECTIONS, descarta los más antiguos
```

### Paso 5 — Hook de React: `hooks/useCategorization.ts`

Archivo nuevo. Sigue la convención `'use client'` de `useExpenses.ts`:

```typescript
'use client';

export function useCategorization() {
  const modelRef = useRef<NaiveBayesModel>(createEmptyModel());

  useEffect(() => {
    modelRef.current = loadModel();  // carga al montar, solo una vez
  }, []);

  const suggestCategory = useCallback((description: string): Suggestion | null => {
    return categorizationSuggest(description, modelRef.current);
  }, []); // modelRef es estable

  const recordCorrection = useCallback((
    description: string,
    suggestedCategory: Category,
    correctedCategory: Category
  ) => {
    const tokens = extractTokens(normalizeText(description));
    const updated = trainModel(modelRef.current, tokens, correctedCategory);
    modelRef.current = updated;
    saveModel(updated);
    appendCorrection({ description, normalizedTokens: tokens, suggestedCategory, correctedCategory, timestamp: new Date().toISOString() });
  }, []);

  const modelStats = useMemo(() => ({
    totalCorrections: modelRef.current.totalDocs,
    isActive: modelRef.current.totalDocs >= MIN_DOCS_FOR_MODEL,
  }), []); // actualizar esto requiere un trigger; ver nota abajo*

  return { suggestCategory, recordCorrection, modelStats };
}
```

*Nota: `modelStats` derivado de un `useRef` no se actualizará reactivamente. Para la primera versión, esto es aceptable: el badge no depende de `modelStats`, y la estadística del modelo es información secundaria. Si se implementa la página de configuración del modelo en el futuro, se puede mover el modelo a `useState`.

### Paso 6 — Integración en `components/ExpenseForm.tsx`

Modificaciones mínimas al archivo existente:

**Agregar imports:**
```typescript
import { useCategorization } from '@/hooks/useCategorization';
import { Suggestion } from '@/lib/types';
```

**Dentro del componente, después de `useForm`:**
```typescript
const { suggestCategory, recordCorrection } = useCategorization();
const [activeSuggestion, setActiveSuggestion] = useState<Suggestion | null>(null);
const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
const isFirstRender = useRef(true);

const description = watch('description');
const currentCategory = watch('category');
```

**useEffect para sugerencia (descripción cambia):**
```typescript
useEffect(() => {
  // En modo edición, ignorar el render inicial
  if (isEditing && isFirstRender.current) {
    isFirstRender.current = false;
    return;
  }
  isFirstRender.current = false;

  if (debounceRef.current) clearTimeout(debounceRef.current);

  if (!description || description.length < 3) {
    setActiveSuggestion(null);
    return;
  }

  debounceRef.current = setTimeout(() => {
    const suggestion = suggestCategory(description);
    if (suggestion) {
      setValue('category', suggestion.category);
      setActiveSuggestion(suggestion);
    } else {
      setActiveSuggestion(null);
    }
  }, 300);

  return () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  };
}, [description]);
```

**useEffect para detectar corrección (categoría cambia manualmente):**
```typescript
useEffect(() => {
  if (isFirstRender.current) return; // evitar trigger en mount
  if (!activeSuggestion) return;
  if (currentCategory === activeSuggestion.category) return; // sin cambio

  // El usuario cambió la categoría respecto a la sugerida → corrección
  recordCorrection(description, activeSuggestion.category, currentCategory);
  setActiveSuggestion(null);
}, [currentCategory]);
```

**Limpiar suggestion en submit:**
```typescript
const handleFormSubmit = (data: FormValues) => {
  setActiveSuggestion(null); // limpiar antes del reset
  onSubmit({ ... });
  if (!isEditing) reset({ ... });
};
```

**Badge visual en el JSX del selector de categoría:**
```tsx
{/* Category */}
<div>
  <label className="block text-sm font-medium text-slate-700 mb-1.5">
    Categoría
  </label>
  <select {...register('category')} className={cn(...)}>
    {CATEGORIES.map(cat => (
      <option key={cat.label} value={cat.label}>
        {cat.emoji} {cat.label}
      </option>
    ))}
  </select>
  {activeSuggestion && (
    <p className={cn(
      'mt-1.5 text-xs font-medium flex items-center gap-1',
      activeSuggestion.confidence >= 0.85 ? 'text-emerald-600' : 'text-slate-400'
    )}>
      {activeSuggestion.confidence >= 0.85 ? '✨' : '~'}{' '}
      {activeSuggestion.confidence >= 0.85
        ? 'Sugerido automáticamente · ¿No es correcto? Cámbialo'
        : 'Sugerencia · Puedes cambiarlo'}
    </p>
  )}
  {errors.category && (
    <p className="mt-1.5 text-sm text-red-500">{errors.category.message}</p>
  )}
</div>
```

### Paso 7 — Verificación final

```bash
npm run build   # debe compilar sin errores
npm run lint    # debe pasar sin warnings
```

Checklist de pruebas manuales del apartado 10.2.

---

## Resumen de decisiones técnicas clave

| Decisión | Alternativa rechazada | Razón |
|---|---|---|
| Naive Bayes sin dependencias | TensorFlow.js | +300KB de bundle sin beneficio real para 6 categorías |
| Motor en `lib/` (funciones puras) | Lógica en el hook | Testable, reutilizable, no acopla al ciclo de React |
| Modelo en `useRef` (no `useState`) | `useState` | Evita re-renders en cada keystroke |
| Debounce con `useRef` | Librería lodash/debounce | Sin dependencia extra; el patrón es trivial |
| Threshold de confianza 0.75 | 0.5 o 0.9 | 0.5 genera demasiados falsos positivos; 0.9 es demasiado conservador |
| Activar modelo con ≥ 15 correcciones | 5 o 50 | Balance entre utilidad temprana y evitar sobreajuste con pocos datos |
| Laplace smoothing α=1 | α=0 (sin suavizado) | α=0 genera probabilidades cero para tokens no vistos → infinitos en log |
| No tocar `useExpenses.ts` | Integrar en `useExpenses` | Principio de responsabilidad única; categorización es independiente |

---

*Este plan fue elaborado analizando directamente el código fuente de `ExpenseForm.tsx`, `useExpenses.ts`, `lib/storage.ts`, `lib/types.ts`, `lib/constants.ts`, `lib/utils.ts`, `components/ExpenseList.tsx` y todas las páginas de `app/`. No se modificó ningún archivo del proyecto.*
