# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

# Language Requirement

Claude MUST always respond in Spanish when interacting with this project.

All explanations, analysis, summaries, and comments provided to the user should be written in Spanish.

The application UI must also remain in Spanish.

---

# Commands

```bash
npm run dev       # Start development server (http://localhost:3000)
npm run build     # Production build
npm run lint      # ESLint check
```

These commands must be used to verify the project builds correctly before committing changes.

---

# Architecture

Tech stack used in this project:

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Recharts
- React Hook Form
- Zod
- localStorage for persistence

All UI text is in Spanish (es-MX locale, MXN currency).

---

# Key Files

| Path | Purpose |
|------|--------|
| `lib/types.ts` | Core types: Expense, Category, ExpenseFilter |
| `lib/constants.ts` | Categories and category lookup |
| `lib/storage.ts` | localStorage CRUD and sample data initialization |
| `lib/utils.ts` | Utility functions including exportToCSV |
| `hooks/useExpenses.ts` | Central state hook for expense management |

---

# Pages (App Router)

```
/                  -> app/page.tsx
/gastos            -> app/gastos/page.tsx
/agregar           -> app/agregar/page.tsx
/editar/[id]       -> app/editar/[id]/page.tsx
```

Dashboard contains:

- summary cards
- charts
- recent expenses

---

# State Management

`useExpenses` is the single source of truth.

It loads data from localStorage and exposes:

- addExpense
- updateExpense
- deleteExpense
- getExpenseById
- getFilteredExpenses(filter)

Analytics data provided:

- total
- thisMonthTotal
- lastMonthTotal
- categoryData
- monthlyData
- recentExpenses

Avoid introducing additional global state libraries unless necessary.

---

# Charts

Charts are built using Recharts.

They are loaded using:

```
dynamic(..., { ssr: false })
```

Any new chart component must include:

```
'use client'
```

to avoid SSR issues.

---

# Adding a New Category

To add a category:

1. Add it to the `Category` union in:

```
lib/types.ts
```

2. Add the category entry in:

```
lib/constants.ts
```

3. Update the Zod validation enum in:

```
components/ExpenseForm.tsx
```

---

# Development Workflow

All development must follow this workflow:

1. Create a feature branch before modifying code.

```
feature-[short-description]
```

Example:

```
feature-export-improvements
```

2. Never work directly on `main`.

3. Implement the feature.

4. Verify build and lint:

```bash
npm run build
npm run lint
```

5. Test the feature manually in the browser.

6. Write a clear commit message.

Example:

```
feat: improve export functionality
```

---

# Git Branch Strategy

Branch naming convention:

```
feature-[feature-name]
```

Examples:

```
feature-data-export-v1
feature-data-export-v2
feature-data-export-v3
feature-ui-improvements
```

Never commit directly to `main`.

---

# Code Standards

All new code must follow these rules:

- Use TypeScript for all new code.
- Prefer small reusable components.
- Avoid heavy logic inside React components.
- Move reusable logic into:

```
/lib
/hooks
```

- Prefer Tailwind CSS utilities over custom CSS.
- Maintain consistency with existing architecture.

---

# UI Standards

User interface rules:

- All visible UI text must remain in Spanish.
- The app must support light mode and dark mode.
- Maintain consistent design patterns across pages.
- Avoid unnecessary UI complexity.

---

# Export Feature Guidelines

Export features must follow these principles:

- File generation logic must live in:

```
/lib
```

- UI components must live in:

```
/components
```

- CSV export must remain the base export format.
- Additional formats (JSON, PDF, cloud exports) must be implemented modularly.

---

# Quality Gates

Before committing code:

```bash
npm run build
npm run lint
```

The following conditions must be met:

- No TypeScript errors
- No lint errors
- Feature tested manually in the UI
- Code compiles successfully

---

# AI Collaboration Guidelines

Claude must follow these rules:

- Maintain consistency with the existing architecture
- Avoid rewriting working code unnecessarily
- Prefer incremental improvements over large refactors
- Explain technical decisions when changes are complex

When multiple solutions exist:

1. Explain advantages
2. Explain disadvantages
3. Recommend the best option

## Reglas para documentación
- Toda documentación debe redactarse en español, salvo términos técnicos necesarios.
- Antes de crear nuevos documentos, revisar `README.md`, `docs/` y archivos relacionados para seguir el estilo del proyecto.
- La documentación para usuarios debe ser simple, paso a paso, e incluir placeholders de capturas si no existen imágenes reales.
- La documentación técnica debe enlazar a la guía de usuario correspondiente, y viceversa.
