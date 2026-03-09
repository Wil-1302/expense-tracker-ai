'use client';

import { useExpenses } from '@/hooks/useExpenses';
import ExpenseList from '@/components/ExpenseList';

export default function GastosPage() {
  const { expenses, isLoaded, deleteExpense, getFilteredExpenses } = useExpenses();

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Mis Gastos</h1>
        <p className="text-slate-500 text-sm mt-0.5">Gestiona y filtra todos tus gastos</p>
      </div>
      <ExpenseList
        expenses={expenses}
        onDelete={deleteExpense}
        getFiltered={getFilteredExpenses}
      />
    </div>
  );
}
