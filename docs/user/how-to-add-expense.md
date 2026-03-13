# Cómo usar: Agregar Gasto

## ¿Qué hace esta función?

La función **Agregar Gasto** te permite registrar un nuevo gasto en tu historial personal de finanzas. Puedes indicar en qué gastaste, cuánto dinero fue, en qué categoría cae (comida, transporte, etc.) y en qué fecha ocurrió.

Una vez guardado, el gasto aparece en tu lista y automáticamente actualiza el resumen y las gráficas del panel principal.

---

## Antes de empezar

- No necesitas crear una cuenta ni iniciar sesión.
- La aplicación guarda tus gastos directamente en tu navegador (no se envía información a ningún servidor).
- Puedes agregar gastos de cualquier fecha pasada, pero **no de fechas futuras**.

---

## Pasos para usarla

### Paso 1: Abrir la pantalla para agregar un gasto

Desde cualquier página de la aplicación, haz clic en el botón **"Agregar Gasto"** o navega directamente a la sección `/agregar`.

![Captura pendiente: pantalla principal con botón "Agregar Gasto" visible](../assets/placeholders/add-expense-step-1.png)

> Pendiente: agregar captura de pantalla de este paso.

---

### Paso 2: Llenar el formulario

Verás un formulario con cuatro campos:

#### Campo 1 — Descripción
Escribe una breve descripción de en qué gastaste.

- Ejemplo: `Almuerzo en restaurante`, `Factura de luz`, `Uber al trabajo`
- Máximo **100 caracteres**.
- Este campo es **obligatorio**.

#### Campo 2 — Monto (MXN)
Ingresa la cantidad de dinero gastada en pesos mexicanos.

- Usa punto (`.`) como separador decimal. Ejemplo: `250.50`
- El monto debe ser **mayor a cero**.
- Mientras escribes, verás una vista previa del monto formateado debajo del campo.

#### Campo 3 — Categoría
Selecciona la categoría que mejor describe el gasto:

| Categoría | Descripción |
|-----------|-------------|
| 🍽️ Comida | Restaurantes, supermercado, cafeterías |
| 🚗 Transporte | Gasolina, Uber, transporte público |
| 🎬 Entretenimiento | Cine, conciertos, suscripciones |
| 🛍️ Compras | Ropa, electrónicos, artículos del hogar |
| 📄 Facturas | Servicios como luz, internet, renta |
| 📦 Otro | Cualquier gasto que no encaje en las anteriores |

#### Campo 4 — Fecha
Selecciona la fecha en que realizaste el gasto.

- Por defecto se muestra la **fecha de hoy**.
- Puedes seleccionar cualquier fecha **anterior o igual a hoy**.
- No es posible registrar gastos con fecha futura.

![Captura pendiente: formulario con los cuatro campos llenos](../assets/placeholders/add-expense-step-2.png)

> Pendiente: agregar captura de pantalla de este paso.

---

### Paso 3: Guardar el gasto

Una vez que hayas llenado todos los campos, haz clic en el botón **"Agregar Gasto"** (botón azul en la parte inferior del formulario).

Si algún campo tiene un error, verás un mensaje en rojo debajo del campo correspondiente y el gasto **no se guardará** hasta que corrijas el error.

![Captura pendiente: botones "Cancelar" y "Agregar Gasto" al final del formulario](../assets/placeholders/add-expense-step-3.png)

> Pendiente: agregar captura de pantalla de este paso.

---

### Paso 4: Confirmar que el gasto fue guardado

Después de hacer clic en "Agregar Gasto", serás llevado automáticamente a la **lista de gastos**, donde podrás ver el nuevo registro al inicio de la lista.

![Captura pendiente: lista de gastos con el nuevo gasto visible al inicio](../assets/placeholders/add-expense-step-4.png)

> Pendiente: agregar captura de pantalla de este paso.

---

## Resultado esperado

Si todo salió bien:

- Serás redirigido a la página de lista de gastos.
- El nuevo gasto aparece en la lista, ordenado por fecha (el más reciente primero).
- El **panel principal** (Dashboard) actualizará automáticamente los totales y gráficas para incluir el nuevo gasto.

---

## Problemas comunes

### El botón "Agregar Gasto" no hace nada
**Causa:** Uno o más campos tienen errores de validación.
**Solución:** Revisa que todos los campos estén llenos y que el monto sea un número mayor a cero. Los campos con error muestran un borde rojo y un mensaje explicativo.

---

### No puedo seleccionar una fecha de este mes o del pasado
**Causa:** El campo de fecha solo muestra el mes actual. Usa las flechas del calendario para navegar a meses anteriores.
**Solución:** En el selector de fecha, haz clic en el mes/año para navegar a fechas anteriores.

---

### Ingresé un monto con coma (,) y no funciona
**Causa:** El campo de monto utiliza punto (`.`) como separador decimal, no coma.
**Solución:** Escribe el monto con punto. Ejemplo: `1250.75` en lugar de `1250,75`.

---

### Cometí un error al agregar el gasto
**Solución:** Ve a la lista de gastos (`/gastos`), encuentra el gasto incorrecto y usa la opción **Editar** para corregirlo.

---

### Quiero cancelar sin guardar
Haz clic en el botón **"Cancelar"** (botón gris) para regresar a la página anterior sin guardar ningún cambio.

---

## Más información

- Para editar un gasto ya registrado, consulta la funcionalidad de edición.
- Para ver y filtrar todos tus gastos, ve a la sección **Mis Gastos** (`/gastos`).
- Para exportar tus gastos a CSV, usa la opción de exportación disponible en la lista de gastos.

Documentación técnica para desarrolladores:

[`../dev/add-expense-implementation.md`](../dev/add-expense-implementation.md)
