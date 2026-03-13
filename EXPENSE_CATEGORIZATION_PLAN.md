# Plan Técnico: Sistema de Categorización Inteligente de Gastos

> Análisis completo previo a implementación.
> Fecha: 2026-03-12
> Estado: Borrador para revisión

---

## 1. Desafíos Técnicos Principales

### 1.1 Cold Start (arranque en frío)

El problema más crítico. Un usuario nuevo tiene **cero datos etiquetados**. Cualquier modelo de ML puro que dependa del historial del usuario será inútil en las primeras sesiones. La solución no puede ignorar esto: el sistema debe ser útil desde el primer gasto registrado.

### 1.2 Escasez de datos

Incluso usuarios activos rara vez tienen más de unos cientos de gastos. Los modelos de ML supervisado necesitan miles de ejemplos bien distribuidos para generalizar. Con 6 categorías y quizás 50-200 gastos reales, la muestra por categoría puede ser de apenas 5-30 ejemplos, insuficiente para un clasificador de texto convencional.

### 1.3 Ambigüedad semántica

Las descripciones son texto libre, breve y poco estructurado:

- `"OXXO"` → ¿Comida? ¿Compras? ¿Facturas? (pago de servicios en OXXO)
- `"Amazon"` → ¿Compras? ¿Entretenimiento? (Prime Video, libro, audífonos)
- `"Uber"` → ¿Transporte? ¿Comida? (Uber Eats vs Uber ride)
- `"Banco Santander"` → ¿Facturas? ¿podría ser cualquier pago?

El significado no está en la palabra sola, sino en el contexto del usuario, el monto y el patrón de uso.

### 1.4 Variabilidad lingüística

Los usuarios escriben en español, inglés, mezcla (Spanglish), abreviaturas, nombres de marcas, direcciones y errores tipográficos:

```
"mcdonalds" / "McDonald's" / "MCDO" / "mc donalds" / "macdonal"
"CFE" / "cfe luz" / "recibo de luz" / "Comisión Federal"
"telmex" / "Telcel" / "Tel Mex" / "internet telmex"
```

La normalización de texto es tan importante como el modelo en sí.

### 1.5 Restricciones del entorno (sin backend)

La app es 100% cliente, almacenada en `localStorage`. Esto impone:

- **Sin servidor de inferencia**: no hay API a la cual enviar texto
- **Sin entrenamiento remoto**: el modelo no puede crecer con datos de otros usuarios
- **Tamaño de bundle crítico**: TensorFlow.js pesa ~300KB+ (inaceptable para UX)
- **Sin persistencia cross-device**: el modelo aprendido se pierde al cambiar de navegador

### 1.6 Privacidad como restricción de diseño, no afterthought

Las descripciones de gastos son datos sensibles (salud, deudas, hábitos de consumo). Cualquier llamada a una API externa para inferencia (OpenAI, etc.) viola implícitamente la expectativa de privacidad del usuario, incluso si la app no lo anuncia como "privada".

---

## 2. Datos a Recolectar de los Gastos

### 2.1 Señales primarias (disponibles hoy)

| Campo | Valor para categorización | Notas |
|---|---|---|
| `description` | Muy alto | Principal señal de texto |
| `amount` | Medio | Rangos de monto correlacionan con categorías |
| `date` (día del mes) | Bajo-medio | Facturas suelen pagarse inicio/fin de mes |
| `date` (día de semana) | Bajo | Fines de semana → más Entretenimiento/Comida |
| `category` (etiqueta del usuario) | Muy alto | Fuente de verdad para aprendizaje |

### 2.2 Señales derivadas a extraer

```
Tokens normalizados de description:
  - lowercase
  - sin acentos
  - sin caracteres especiales
  - stemming simple (opcional)

Características numéricas:
  - log(amount) — rangos de magnitud
  - amount < 100 | 100-500 | 500-2000 | > 2000
  - día del mes (1-31, normalizado)

Características booleanas:
  - contiene número de teléfono
  - contiene palabra "factura" / "recibo" / "pago"
  - longitud de descripción < 5 caracteres
```

### 2.3 Datos de comportamiento a capturar (nuevos, en localStorage)

```
Por cada corrección del usuario:
  - description original
  - categoría sugerida
  - categoría elegida por el usuario
  - monto
  - timestamp

Por cada aceptación de sugerencia:
  - description
  - categoría aceptada
  - confianza en el momento de aceptación
```

Estos datos son el **conjunto de entrenamiento personal** del modelo.

---

## 3. Estrategia de Aproximación: Reglas → Híbrido

### Veredicto: Híbrido en dos fases, empezando por reglas

No hay una sola respuesta correcta, pero hay una progresión racional:

```
Fase 1: Motor de reglas + diccionario de palabras clave
Fase 2: Clasificador Naive Bayes personal (activado con ≥ 15 gastos etiquetados)
```

### 3.1 Por qué empezar con reglas (no con ML puro)

| Criterio | Reglas | ML puro |
|---|---|---|
| Funciona desde el gasto #1 | ✅ Sí | ❌ No (cold start) |
| Interpretable | ✅ Totalmente | ❌ Caja negra |
| Tamaño de bundle | ✅ ~0 KB extra | ❌ 300KB+ (TF.js) |
| Mantenible | ✅ Fácil | ❌ Requiere reentrenamiento |
| Personalizable por usuario | ⚠️ Solo con reglas custom | ✅ Se adapta |
| Mejora con el tiempo | ❌ No | ✅ Sí |

**Conclusión fase 1**: Un diccionario de palabras clave bien construido para el mercado mexicano cubrir el 70-80% de los casos comunes con alta precisión.

### 3.2 Por qué añadir Naive Bayes (no un modelo más complejo)

Naive Bayes multinomial para clasificación de texto tiene propiedades ideales para este caso:

- **Entrenamiento incremental**: se puede actualizar con cada nueva corrección sin reentrenar desde cero
- **Funciona con pocos datos**: converge útilmente con 10-30 ejemplos por clase
- **Tamaño de modelo**: el modelo serializado son simples conteos de frecuencia → pocos KB en localStorage
- **Velocidad de inferencia**: microsegundos en browser
- **Implementación sin dependencias**: ~80 líneas de TypeScript puro

### 3.3 Por qué NO usar TensorFlow.js, transformers o embeddings

- TF.js bundle: mínimo 300KB, hasta 2MB con modelos pre-entrenados
- Los modelos de lenguaje pre-entrenados (BERT, etc.) son overkill para 6 categorías y texto corto
- La latencia de carga destruiría la percepción de rendimiento de la app
- El problema no requiere comprensión semántica profunda: "mcdonalds" → Comida es un lookup, no inferencia semántica

### 3.4 Por qué no API externa (OpenAI, Claude, etc.)

- Requiere backend o exponer API key en cliente (inaceptable)
- Latencia de red en cada keystroke
- Costo variable y dependencia de disponibilidad
- **Rompe la garantía de privacidad local**
- Requiere conexión a internet (la app funciona offline hoy)

---

## 4. Privacidad y Almacenamiento Local

### 4.1 Principios

1. **Ningún dato de gasto sale del dispositivo** — cero requests a servidores externos
2. **El modelo vive en localStorage** — igual que los gastos
3. **El usuario puede resetear el modelo** sin afectar sus gastos
4. **Transparencia**: la UI debe indicar que las sugerencias son locales

### 4.2 Nuevas claves de localStorage

```typescript
// Clave existente
'gastos_tracker_v1'  // array de Expense[]

// Nuevas claves
'gastos_categorization_model_v1'  // pesos del clasificador Naive Bayes
'gastos_categorization_corrections_v1'  // historial de correcciones
'gastos_categorization_rules_v1'  // reglas custom del usuario
```

### 4.3 Estructura del modelo serializado

```typescript
interface CategorizationModel {
  version: number;
  trainedAt: string;
  totalCorrections: number;
  // Frecuencias de tokens por categoría (Naive Bayes)
  tokenFrequencies: Record<Category, Record<string, number>>;
  // Conteo de documentos por categoría
  documentCounts: Record<Category, number>;
  // Vocabulario total
  totalDocuments: number;
}
```

### 4.4 Consideraciones de tamaño

Con 200 gastos y vocabulario de ~500 tokens únicos:

- Modelo serializado: ~50-100 KB (dentro de límites de localStorage)
- localStorage típico: 5-10 MB disponibles
- Sin riesgo de overflow en uso normal

### 4.5 Manejo de expiración / corrupción

- Al cargar el modelo, validar estructura con type guard
- Si está corrupto → silently reset (no afecta gastos)
- Nunca bloquear la UI por errores del modelo

---

## 5. Flujo UX

### 5.1 Flujo principal al agregar un gasto

```
Usuario escribe description en ExpenseForm
         │
         ▼ (debounce 300ms)
suggestCategory(description, amount)
         │
         ├─ confianza > 85% ──► Auto-selecciona categoría
         │                      Muestra badge: "✨ Sugerido"
         │                      Usuario puede cambiar
         │
         ├─ confianza 50-85% ──► Pre-selecciona categoría
         │                       Badge amarillo: "? Sugerencia"
         │                       Dropdown resaltado
         │
         └─ confianza < 50% ──► No auto-selecciona
                                 Muestra ranking de opciones (opcional)
                                 Usuario elige manualmente

Usuario cambia la categoría sugerida
         │
         ▼
recordCorrection(description, amount, correctCategory)
         │
         ▼
Actualizar modelo Naive Bayes (incremental)
```

### 5.2 Indicadores visuales en ExpenseForm

```
[  descripción del gasto  ]
[  monto  ]     [$] 450.00 MXN
[  categoría  ▼ ]  ← dropdown con badge "✨ Sugerido: Comida"
[  fecha  ]
```

Badge de confianza:
- `✨` verde oscuro: alta confianza, auto-seleccionado
- `~` amarillo: media confianza, sugerencia
- Sin badge: baja confianza o sin datos

### 5.3 Gestión del modelo (nueva página o sección de configuración)

Opciones accesibles al usuario:
- Ver estadísticas: "El sistema ha aprendido de 47 correcciones"
- Resetear modelo aprendido
- Ver/editar reglas personalizadas (avanzado)
- Activar/desactivar sugerencias

### 5.4 Feedback loop de aprendizaje

```
Edición de gasto existente:
  Si usuario cambia categoría → registrar como corrección

Bulk categorization (opcional, futuro):
  "Recategorizar gastos similares a esta descripción"
```

---

## 6. Casos Límite y Manejo de Errores

### 6.1 Casos de texto

| Situación | Descripción | Manejo |
|---|---|---|
| Descripción muy corta | "pago", "x", "a" | Usar solo heurística de monto |
| Descripción numérica | "12345", "001" | Ignorar para clasificación de texto |
| Solo emojis | "🍕🍕" | Mapear emoji → categoría si posible |
| Todo mayúsculas | "WALMART" | Normalizar a minúsculas |
| Acentos y ñ | "pañal", "música" | Normalizar o manejar ambos |
| Marca ambigua | "Amazon" | Usar monto como desempate |
| Descripción vacía | `""` | No sugerir, esperar input |
| Descripción muy larga | > 100 chars | Truncar a primeras palabras |
| Mezcla español-inglés | "Uber Eats delivery" | Diccionario bilingüe |

### 6.2 Casos de monto

| Rango | Categoría probable | Confianza |
|---|---|---|
| < $50 MXN | Comida, Transporte | Baja (solo refuerza) |
| $50-$300 MXN | Comida, Entretenimiento | Baja |
| $300-$2,000 MXN | Compras, Facturas | Media |
| > $2,000 MXN | Facturas | Media |

El monto nunca debe ser señal primaria, solo desempate cuando el texto es ambiguo.

### 6.3 Errores técnicos

| Escenario | Manejo |
|---|---|
| localStorage lleno | Catch QuotaExceededError → degradar silenciosamente (no guardar modelo, pero funcionar con reglas) |
| Modelo corrupto en localStorage | try/parse → si falla, reinicializar modelo vacío |
| División por cero en Naive Bayes | Laplace smoothing evita este caso |
| Vocabulario explosivo (spam de descripciones) | Limitar vocabulario a top-N tokens más frecuentes |
| Modelo desactualizado (versión mismatch) | Verificar campo `version` → migrar o reinicializar |

### 6.4 Sesgo del modelo

Si el usuario tiene 90% de gastos en Comida, el modelo tenderá a predecir Comida para todo. Mitigación:

- Aplicar prior de distribución esperada de categorías (suavizado)
- Nunca confiar 100% en el clasificador para categorías infrarepresentadas
- Mantener el motor de reglas activo siempre como capa base

---

## 7. Integración con la Arquitectura Existente

### 7.1 Nuevos archivos

```
lib/
  categorization.ts          ← Motor principal: reglas + Naive Bayes
  categorizationRules.ts     ← Diccionario de palabras clave (mercado MX)
  categorizationStorage.ts   ← CRUD del modelo en localStorage

hooks/
  useCategorization.ts       ← Hook React que expone la API de sugerencias
```

### 7.2 Archivos modificados

```
components/
  ExpenseForm.tsx            ← Integrar sugerencia en tiempo real

lib/
  types.ts                   ← Agregar tipos: CategorizationModel, Suggestion, Correction
```

### 7.3 Descripción de cada módulo nuevo

#### `lib/categorizationRules.ts`

Diccionario estático. No tiene lógica, solo datos:

```typescript
// Estructura conceptual
export const KEYWORD_RULES: Record<string, Category> = {
  // Comida
  'walmart': 'Comida', 'soriana': 'Comida', 'chedraui': 'Comida',
  'oxxo': 'Comida', 'seven': 'Comida', '7eleven': 'Comida',
  'mcdonalds': 'Comida', 'burger': 'Comida', 'pizza': 'Comida',
  'uber eats': 'Comida', 'rappi': 'Comida', 'didifood': 'Comida',
  // Transporte
  'uber': 'Transporte', 'didi': 'Transporte', 'cabify': 'Transporte',
  'gasolina': 'Transporte', 'gas': 'Transporte', 'pemex': 'Transporte',
  'metro': 'Transporte', 'metrobus': 'Transporte', 'combi': 'Transporte',
  // Facturas
  'telmex': 'Facturas', 'telcel': 'Facturas', 'izzi': 'Facturas',
  'cfe': 'Facturas', 'luz': 'Facturas', 'agua': 'Facturas',
  'netflix': 'Facturas', 'spotify': 'Facturas', 'renta': 'Facturas',
  // Entretenimiento
  'cine': 'Entretenimiento', 'cinepolis': 'Entretenimiento',
  'steam': 'Entretenimiento', 'playstation': 'Entretenimiento',
  // Compras
  'amazon': 'Compras', 'mercadolibre': 'Compras', 'liverpool': 'Compras',
  'zara': 'Compras', 'farmacia': 'Compras', 'ropa': 'Compras',
  // ... ~100-150 entradas para mercado MX
};
```

#### `lib/categorization.ts`

Motor central. Funciones puras, sin estado React:

```typescript
// API pública del módulo
export function normalizeText(text: string): string
export function extractTokens(text: string): string[]
export function applyRules(tokens: string[], amount: number): Suggestion | null
export function trainModel(model: CategorizationModel, description: string, category: Category): CategorizationModel
export function classify(model: CategorizationModel, tokens: string[]): CategoryScore[]
export function suggestCategory(description: string, amount: number, model: CategorizationModel): Suggestion

interface Suggestion {
  category: Category;
  confidence: number;  // 0-1
  source: 'rules' | 'model' | 'hybrid';
}

interface CategoryScore {
  category: Category;
  score: number;
}
```

**Lógica de combinación reglas + modelo:**

```
score_final(cat) = w_rules * score_rules(cat) + w_model * score_model(cat)

donde:
  w_rules = 1.0 si modelo tiene < 15 correcciones, sino 0.4
  w_model = 0.0 si modelo tiene < 15 correcciones, sino 0.6
```

Esto garantiza que las reglas dominan al inicio y el modelo personal toma más peso con el tiempo.

#### `lib/categorizationStorage.ts`

Wrapper de localStorage para el modelo:

```typescript
export function loadModel(): CategorizationModel
export function saveModel(model: CategorizationModel): void
export function resetModel(): void
export function loadCorrections(): Correction[]
export function appendCorrection(correction: Correction): void
```

#### `hooks/useCategorization.ts`

Hook React que:

```typescript
export function useCategorization() {
  return {
    suggestCategory: (description: string, amount: number) => Suggestion,
    recordCorrection: (description: string, amount: number, category: Category) => void,
    modelStats: { totalCorrections: number, isActive: boolean },
    resetModel: () => void,
  }
}
```

Internamente:
- Carga el modelo desde localStorage al montar
- Mantiene el modelo en memoria como `useRef` (no causa re-renders)
- `recordCorrection` actualiza el modelo en memoria y persiste a localStorage

#### `components/ExpenseForm.tsx` (modificación)

Cambios mínimos para no romper el formulario existente:

```typescript
// Agregar al hook de formulario:
const { suggestCategory, recordCorrection } = useCategorization();

// useEffect sobre el campo description:
useEffect(() => {
  if (description.length < 3) return;
  const suggestion = suggestCategory(description, parsedAmount);
  if (suggestion.confidence > 0.5) {
    setValue('category', suggestion.category);
    setActiveSuggestion(suggestion);
  }
}, [description, parsedAmount]);

// Al detectar cambio manual de categoría:
// comparar con activeSuggestion.category → si difiere → recordCorrection()
```

### 7.4 Flujo de datos completo

```
ExpenseForm (descripción + monto)
    │
    ▼
useCategorization.suggestCategory()
    │
    ├──► lib/categorization.applyRules()   ← siempre activo
    │       └── lib/categorizationRules    ← diccionario estático
    │
    └──► lib/categorization.classify()    ← solo si modelo activo
             └── CategorizationModel      ← desde localStorage via useRef

Resultado: Suggestion { category, confidence, source }
    │
    ▼
ExpenseForm muestra sugerencia visualmente

Si usuario cambia categoría:
    │
    ▼
useCategorization.recordCorrection()
    │
    ├──► lib/categorization.trainModel()  ← actualiza frecuencias Naive Bayes
    └──► lib/categorizationStorage.saveModel()  ← persiste en localStorage
```

---

## 8. Plan de Implementación por Fases

### Fase 1 — Motor de reglas (prioridad alta)

1. `lib/categorizationRules.ts`: diccionario para mercado MX (~100 entradas)
2. `lib/categorization.ts`: `normalizeText`, `extractTokens`, `applyRules`, `suggestCategory` (solo reglas)
3. `lib/types.ts`: añadir `Suggestion`, `CategorizationModel`, `Correction`
4. `hooks/useCategorization.ts`: versión simplificada (solo reglas, sin modelo)
5. `components/ExpenseForm.tsx`: integrar sugerencia con debounce + badge visual

**Resultado**: Sugerencias automáticas que funcionan desde el primer uso.

### Fase 2 — Aprendizaje personal (prioridad media)

1. `lib/categorizationStorage.ts`: CRUD de modelo y correcciones
2. `lib/categorization.ts`: añadir `trainModel`, `classify` (Naive Bayes)
3. `hooks/useCategorization.ts`: activar modelo cuando hay ≥ 15 correcciones
4. `components/ExpenseForm.tsx`: detectar correcciones del usuario

**Resultado**: La app aprende las preferencias individuales del usuario.

### Fase 3 — UX de gestión del modelo (prioridad baja)

1. Nueva sección en configuración (o página `/configuracion`)
2. Estadísticas del modelo
3. Reset del modelo
4. Reglas personalizadas del usuario

---

## 9. Métricas de Éxito

| Métrica | Objetivo |
|---|---|
| Precisión en top-5 keywords del mercado MX | > 95% (Oxxo, Uber, CFE, etc.) |
| Precisión general con reglas | > 70% |
| Precisión con modelo entrenado (≥ 30 correcciones) | > 85% |
| Tiempo de sugerencia | < 5ms |
| Impacto en bundle size | 0 KB (sin dependencias externas) |
| Impacto en tamaño de localStorage | < 100 KB |

---

## 10. Riesgos y Mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Diccionario de reglas incompleto | Alta | Medio | Iterar con feedback de usuarios, hacer fácil agregar reglas |
| Usuario nunca corrige → modelo no aprende | Alta | Bajo | Reglas siempre activas como fallback |
| localStorage lleno | Baja | Alto | Limitar historial de correcciones a últimas 500 |
| Sesgo por categoría dominante | Media | Medio | Laplace smoothing + prior uniforme |
| Descripción ambigua insoluble | Alta | Bajo | No forzar sugerencia con confianza < 50% |

---

## 11. Lo que NO se implementará

- **TensorFlow.js o cualquier librería de ML externa**: overhead injustificado para 6 categorías
- **Llamadas a APIs externas de IA**: viola privacidad local
- **OCR de recibos o fotos**: fuera del scope de la app actual
- **Categorización en batch retroactiva automática**: puede romper el historial del usuario sin consentimiento
- **Categorías dinámicas creadas por ML**: el sistema de categorías fijas es una decisión de producto, no técnica
- **Modelo compartido entre usuarios**: no hay backend

---

*Este plan fue generado mediante análisis del código fuente existente en `lib/`, `hooks/`, `components/` y `app/`. No se modificó ningún archivo del proyecto durante la elaboración de este análisis.*
