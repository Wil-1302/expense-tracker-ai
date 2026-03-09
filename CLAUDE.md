# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start development server (http://localhost:3000)
npm run build     # Production build
npm run lint      # ESLint check
```

## Architecture

**Tech stack**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts, React Hook Form + Zod, localStorage.

**All UI text is in Spanish** (es-MX locale, MXN currency).

### Key files

| Path | Purpose |
|------|---------|
| `lib/types.ts` | Core types: `Expense`, `Category`, `ExpenseFilter` |
| `lib/constants.ts` | `CATEGORIES` array and `CATEGORY_MAP` lookup |
| `lib/storage.ts` | localStorage CRUD + sample data seeding on first load |
| `lib/utils.ts` | `formatCurrency`, `formatDate`, `exportToCSV`, `generateId` |
| `hooks/useExpenses.ts` | Central state hook — wraps all CRUD + computes `analytics` |

### Pages (App Router)

- `/` → `app/page.tsx` — Dashboard: summary cards, charts, recent expenses
- `/gastos` → `app/gastos/page.tsx` — Full expense list with search/filter
- `/agregar` → `app/agregar/page.tsx` — Add expense form
- `/editar/[id]` → `app/editar/[id]/page.tsx` — Edit expense form

### State management

`useExpenses` is the single source of truth. It loads from localStorage on mount and exposes:
- `addExpense`, `updateExpense`, `deleteExpense`, `getExpenseById`
- `getFilteredExpenses(filter)` — filters by date range, category, text search
- `analytics` — memoized: `total`, `thisMonthTotal`, `lastMonthTotal`, `categoryData`, `monthlyData`, `recentExpenses`

### Charts

Recharts components (`CategoryChart`, `MonthlyChart`) are loaded with `dynamic(..., { ssr: false })` in the dashboard to avoid SSR issues. Mark any new chart components `'use client'`.

### Adding a new category

1. Add to the `Category` union in `lib/types.ts`
2. Add entry to `CATEGORIES` array in `lib/constants.ts`
3. Update the Zod enum in `components/ExpenseForm.tsx`
