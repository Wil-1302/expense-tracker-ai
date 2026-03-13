# Agregar Gasto — Implementación técnica

## Resumen

La funcionalidad de agregar gasto permite al usuario registrar un nuevo gasto con descripción, monto, categoría y fecha. El flujo completo involucra una página dedicada (`/agregar`), un componente de formulario reutilizable (`ExpenseForm`), un hook de estado central (`useExpenses`) y persistencia directa en `localStorage`.

---

## Tipo de funcionalidad

**Frontend**

No existe capa de backend ni API REST. Toda la lógica de negocio, validación y persistencia ocurre en el cliente usando `localStorage` como almacenamiento.

---

## Archivos involucrados

| Archivo | Rol |
|--------|-----|
| `app/agregar/page.tsx` | Página de la ruta `/agregar`. Orquesta el formulario y la navegación post-submit. |
| `components/ExpenseForm.tsx` | Formulario reutilizable para crear y editar gastos. Contiene validación con Zod. |
| `hooks/useExpenses.ts` | Hook central de estado. Expone `addExpense` y sincroniza con `localStorage`. |
| `lib/types.ts` | Define los tipos `Expense`, `Category`, `ExpenseFilter` y `CategoryInfo`. |
| `lib/constants.ts` | Define el array `CATEGORIES` y el mapa `CATEGORY_MAP` con colores y emojis. |
| `lib/storage.ts` | CRUD sobre `localStorage`. Incluye generación de datos de muestra en primer arranque. |
| `lib/utils.ts` | Funciones auxiliares: `generateId`, `getTodayString`, `formatCurrency`, `cn`. |

---

## Arquitectura y flujo

```
Usuario navega a /agregar
        │
        ▼
app/agregar/page.tsx
  - Importa useExpenses() → obtiene addExpense
  - Renderiza <ExpenseForm onSubmit={handleSubmit} />
        │
        ▼
components/ExpenseForm.tsx
  - Inicializa react-hook-form con zodResolver
  - Valores por defecto: descripción vacía, monto vacío,
    categoría "Comida", fecha = hoy
  - Usuario llena campos → validación en tiempo real
  - Al hacer submit → handleFormSubmit()
        │
        ▼
app/agregar/page.tsx → handleSubmit()
  - Llama addExpense(data) del hook
        │
        ▼
hooks/useExpenses.ts → addExpense()
  - Genera id único con generateId()
  - Agrega createdAt: new Date().toISOString()
  - Inserta al inicio del array, reordena por fecha descendente
  - Llama saveExpenses(updated) → escribe en localStorage
  - Actualiza estado React
        │
        ▼
router.push('/gastos')
  - El formulario se resetea
  - El usuario ve el gasto en la lista
```

---

## API / Contratos / Interfaces

### Tipo `Expense` (`lib/types.ts`)

```typescript
interface Expense {
  id: string;           // generado automáticamente (base36 + random)
  date: string;         // formato YYYY-MM-DD
  amount: number;       // valor positivo, hasta 2 decimales
  category: Category;   // unión de 6 valores predefinidos
  description: string;  // máx. 100 caracteres
  createdAt: string;    // ISO 8601, generado automáticamente
}
```

### Tipo `Category` (`lib/types.ts`)

```typescript
type Category = 'Comida' | 'Transporte' | 'Entretenimiento' | 'Compras' | 'Facturas' | 'Otro';
```

### Props de `ExpenseForm` (`components/ExpenseForm.tsx`)

```typescript
interface Props {
  defaultValues?: Expense;  // usado para edición; opcional en creación
  onSubmit: (data: Omit<Expense, 'id' | 'createdAt'>) => void;
  isEditing?: boolean;       // controla texto del botón y reseteo del form
}
```

### Método `addExpense` (`hooks/useExpenses.ts`)

```typescript
addExpense(data: Omit<Expense, 'id' | 'createdAt'>): Expense
```

Recibe los campos del formulario sin `id` ni `createdAt`, los genera internamente y devuelve el objeto `Expense` completo.

### Schema Zod de validación (`components/ExpenseForm.tsx`)

```typescript
const schema = z.object({
  description: z.string().min(1).max(100),
  amount: z.string().refine(val => !isNaN(Number(val)) && Number(val) > 0),
  category: z.enum(['Comida', 'Transporte', 'Entretenimiento', 'Compras', 'Facturas', 'Otro']),
  date: z.string().min(1),
});
```

> **Nota:** `amount` se recibe como `string` desde el input HTML y se convierte a `number` en `handleFormSubmit` antes de llamar a `onSubmit`.

---

## Detalles de implementación

### Generación de ID único (`lib/utils.ts`)

```typescript
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}
```

Combina timestamp en base36 con sufijo aleatorio. No garantiza colisión cero en volumen muy alto, pero es suficiente para uso personal en localStorage.

### Restricción de fecha futura

El campo de fecha usa `max={getTodayString()}` en el input HTML, impidiendo seleccionar fechas futuras. Esta restricción es solo a nivel UI; no hay validación adicional en el hook.

### Preview de monto en tiempo real

Mientras el usuario escribe el monto, se muestra el valor formateado en MXN:

```typescript
const amountValue = watch('amount');
const parsedAmount = Number(amountValue);
// Si parsedAmount > 0, renderiza formatCurrency(parsedAmount)
```

### Reseteo del formulario post-submit

Al crear (no editar), el formulario vuelve a sus valores por defecto:

```typescript
if (!isEditing) {
  reset({ description: '', amount: '', category: 'Comida', date: getTodayString() });
}
```

La redirección a `/gastos` ocurre en la página, no en el componente, preservando la reutilización del formulario en edición.

### Orden de gastos

Tanto al agregar como al persistir, los gastos se ordenan por `date` descendente (más reciente primero):

```typescript
.sort((a, b) => b.date.localeCompare(a.date))
```

### Inicialización con datos de muestra (`lib/storage.ts`)

En el primer acceso, si `localStorage` no contiene datos, se genera un conjunto de 20 gastos de muestra distribuidos en los últimos 3 meses. La clave utilizada es `gastos_tracker_v1`.

---

## Dependencias

| Dependencia | Versión | Uso |
|-------------|---------|-----|
| `react-hook-form` | ^7.52.1 | Gestión de estado del formulario y validación |
| `@hookform/resolvers` | ^3.9.0 | Integración de Zod con react-hook-form |
| `zod` | ^3.23.8 | Schema de validación tipado |
| `lucide-react` | ^0.400.0 | Icono `PlusCircle` en el encabezado |
| `tailwind-merge` + `clsx` | — | Utilidad `cn()` para clases condicionales |
| `next/navigation` | — | `useRouter` para redirigir post-submit y botón Cancelar |

---

## Decisiones técnicas y consideraciones

### Validación solo en cliente
No existe validación en servidor porque la app no tiene backend. Toda la validación es Zod + HTML constraints (`max`, `min`, `step`).

### `amount` como string en el formulario
Los inputs `type="number"` en HTML devuelven strings. El schema Zod valida el string, pero al llamar `onSubmit` el valor ya se convierte a `number`. Esto evita problemas con `NaN` en formularios vacíos.

### Reutilización de `ExpenseForm`
El mismo componente se usa en `/agregar` y `/editar/[id]`. La diferencia se controla con la prop `isEditing` y `defaultValues`. Esto centraliza las reglas de validación y evita duplicación.

### Persistencia síncrona
`saveExpenses` escribe en `localStorage` de forma síncrona dentro del callback de `setExpenses`. No hay manejo de errores de cuota de almacenamiento; si `localStorage` está lleno, la escritura falla silenciosamente.

### Accesibilidad
Los campos tienen `<label>` explícitos. Los errores de validación se muestran como texto con clase `text-red-500`. No se usan atributos ARIA adicionales (`aria-describedby`, `aria-invalid`). **Área de mejora potencial.**

---

## Limitaciones o trabajo pendiente

- [ ] No hay validación de cuota en `localStorage`; errores de escritura fallan silenciosamente.
- [ ] La restricción de fecha futura solo existe en el atributo HTML `max`; no se valida en Zod.
- [ ] No hay atributos ARIA en campos con error (`aria-invalid`, `aria-describedby`).
- [ ] El ID generado con `Date.now() + random` no es UUID; podría reemplazarse con `crypto.randomUUID()` para mayor robustez.
- [ ] No existe confirmación de éxito después de agregar el gasto (solo redirección).

---

## Relación con otras funcionalidades

- **Editar gasto:** Reutiliza `ExpenseForm` con `isEditing=true` y `defaultValues`. Ver `app/editar/[id]/page.tsx`.
- **Lista de gastos:** Destino de la redirección post-submit. Ver `app/gastos/page.tsx`.
- **Dashboard:** Consume `analytics` del hook `useExpenses`, que se recalcula al agregar un gasto.
- **Exportar CSV:** `lib/utils.ts → exportToCSV()` opera sobre el mismo array gestionado por `useExpenses`.

---

## Documentación para usuarios

Ver también: [`../user/how-to-add-expense.md`](../user/how-to-add-expense.md)
