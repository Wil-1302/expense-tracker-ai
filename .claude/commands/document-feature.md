---
description: Genera documentación técnica para desarrolladores y guía de usuario para una nueva funcionalidad
argument-hint: <nombre-de-la-funcionalidad>
---

# Command: document-feature

Tu tarea es generar documentación completa para una funcionalidad nueva del proyecto.

## Entrada
Nombre de la funcionalidad: **$ARGUMENTS**

Si no se proporciona un nombre de funcionalidad válido, responde exactamente:

Debes indicar el nombre de la funcionalidad. Ejemplo: /document-feature reset-password

## Objetivo
Generar automáticamente dos archivos de documentación separados:

1. **Documentación para desarrolladores**
   - Especificaciones técnicas
   - Detalles de API
   - Notas de implementación
   - Dependencias
   - Consideraciones de arquitectura
   - Archivos relevantes

2. **Documentación para usuarios**
   - Explicación simple
   - Instrucciones paso a paso
   - Marcadores de posición para capturas de pantalla
   - Casos comunes y solución rápida de problemas
   - Enlaces a documentación relacionada

## Reglas generales
- Redacta toda la documentación en **español**, salvo nombres técnicos, endpoints, clases, funciones o rutas.
- Analiza primero la estructura del proyecto y los patrones de documentación existentes antes de escribir nada.
- Sigue el estilo ya usado en el proyecto dentro de `docs/`, `README.md`, `CLAUDE.md` y cualquier guía existente.
- Si hay documentación previa relacionada, enlázala explícitamente.
- Si la funcionalidad no está implementada por completo, documenta lo existente y marca claramente lo pendiente.
- No inventes endpoints, parámetros, flujos ni comportamientos no presentes en el código. Si algo no está claro, indícalo.
- Usa nombres de archivo en formato kebab-case.
- Añade referencias cruzadas entre la documentación técnica y la documentación de usuario.

## Paso 1: Analizar el proyecto
Antes de generar archivos:

1. Busca archivos de documentación existentes en:
   - `docs/`
   - `README.md`
   - `CLAUDE.md`
   - `.claude/`
   - otras guías relevantes del proyecto

2. Busca el código relacionado con la funcionalidad `$ARGUMENTS` en:
   - frontend: `app/`, `components/`, `hooks/`
   - lógica compartida: `lib/`
   - rutas API si existen: `app/api/`

3. Determina si la funcionalidad es:
   - **frontend**
   - **backend**
   - **full-stack**

Haz esta clasificación basándote en los archivos realmente encontrados.

## Paso 2: Normalizar nombres
Convierte el nombre de la funcionalidad a kebab-case para los nombres de archivo.

Ejemplo:
- funcionalidad: `reset password`
- dev doc: `docs/dev/reset-password-implementation.md`
- user doc: `docs/user/how-to-reset-password.md`

## Paso 3: Crear documentación para desarrolladores
Genera un archivo en:

`docs/dev/<feature-slug>-implementation.md`

La documentación para desarrolladores debe incluir estas secciones:

# <Nombre de la funcionalidad> — Implementación técnica

## Resumen
Breve descripción técnica de la funcionalidad.

## Tipo de funcionalidad
Indicar si es frontend, backend o full-stack y explicar por qué.

## Archivos involucrados
Lista de archivos realmente relacionados con una breve descripción de cada uno.

## Arquitectura y flujo
Explicar cómo funciona internamente la característica.

## API / contratos / interfaces
Incluir según corresponda:
- endpoints
- métodos HTTP
- payloads
- respuestas
- props
- hooks
- servicios
- funciones públicas
- modelos

## Detalles de implementación
Explicar la lógica clave encontrada en el código.

## Dependencias
Librerías, servicios, utilidades o módulos utilizados.

## Decisiones técnicas y consideraciones
Validaciones, seguridad, manejo de errores, estados, rendimiento, accesibilidad, etc.

## Limitaciones o trabajo pendiente
Qué falta, qué está parcial o qué debería mejorarse.

## Relación con otras funcionalidades
Enlaces a documentación relacionada ya existente.

## Documentación para usuarios
Ver también: `../user/how-to-<feature-slug>.md`

## Paso 4: Crear documentación para usuarios
Genera un archivo en:

`docs/user/how-to-<feature-slug>.md`

La documentación para usuarios debe incluir estas secciones:

# Cómo usar: <Nombre de la funcionalidad>

## ¿Qué hace esta función?
Explicación sencilla, orientada a usuario final.

## Antes de empezar
Requisitos previos, permisos o estado necesario.

## Pasos para usarla
Instrucciones claras, numeradas y fáciles de seguir.

Después de los pasos relevantes, inserta marcadores de posición para capturas de pantalla con este formato:

![Captura pendiente: <descripción breve de la pantalla>](../assets/placeholders/<feature-slug>-step-X.png)

> Pendiente: agregar captura de pantalla de este paso.

## Resultado esperado
Qué debería ver el usuario si todo sale bien.

## Problemas comunes
Errores frecuentes o dudas comunes con explicación sencilla.

## Más información
Enlace a la documentación técnica:

`../dev/<feature-slug>-implementation.md`

## Paso 5: Ajustes según el tipo de funcionalidad
Adapta el contenido según la clasificación detectada:

### Si es frontend
Enfatiza:
- pantallas
- componentes
- estados visuales
- validaciones UI
- interacción del usuario
- accesibilidad
- capturas de pantalla

### Si es backend
Enfatiza:
- endpoints
- request/response
- servicios
- validaciones
- seguridad
- logs
- manejo de errores

### Si es full-stack
Combina ambos enfoques y explica:
- flujo desde UI hasta backend
- intercambio de datos
- validaciones cruzadas
- dependencias entre cliente y servidor

## Paso 6: Enlace automático con documentación relacionada
Busca documentación relacionada ya existente y agrega una sección de “Ver también” en ambos archivos si encuentras coincidencias por:
- nombre de módulo
- rutas
- servicios compartidos
- componentes reutilizados
- APIs relacionadas
- flujos similares

## Paso 7: Capturas de pantalla automáticas
Si el entorno permite generar capturas automáticamente, hazlo y guárdalas en una ruta coherente dentro de `docs/assets/`.
Si no es posible, deja únicamente los placeholders sin bloquear la generación de la documentación.

## Paso 8: Crear los archivos
Después del análisis, crea ambos archivos con contenido completo.

## Formato de salida final
Al terminar, muestra un resumen breve con:
- tipo de funcionalidad detectado
- archivos analizados más importantes
- rutas de los dos archivos generados
- si se agregaron placeholders o capturas reales
- documentación relacionada enlazada

No pidas confirmación. Realiza la tarea directamente.
