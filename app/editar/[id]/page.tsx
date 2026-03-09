'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Pencil, AlertCircle } from 'lucide-react';
import { useExpenses } from '@/hooks/useExpenses';
import ExpenseForm from '@/components/ExpenseForm';
import { Expense } from '@/lib/types';

export default function EditarPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { getExpenseById, updateExpense, isLoaded } = useExpenses();
  const [expense, setExpense] = useState<Expense | undefined>(undefined);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (isLoaded) {
      const found = getExpenseById(params.id);
      if (found) {
        setExpense(found);
      } else {
        setNotFound(true);
      }
    }
  }, [isLoaded, params.id, getExpenseById]);

  const handleSubmit = (data: Omit<Expense, 'id' | 'createdAt'>) => {
    updateExpense(params.id, data);
    router.push('/gastos');
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="bg-red-100 inline-flex p-4 rounded-full mb-4">
          <AlertCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 mb-2">Gasto no encontrado</h2>
        <p className="text-slate-500 mb-6">No se pudo encontrar el gasto que intentas editar.</p>
        <button
          onClick={() => router.push('/gastos')}
          className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
        >
          Volver a Mis Gastos
        </button>
      </div>
    );
  }

  if (!expense) return null;

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <div className="bg-amber-100 p-2 rounded-lg">
            <Pencil className="w-5 h-5 text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Editar Gasto</h1>
        </div>
        <p className="text-slate-500 text-sm mt-1">Modifica los datos del gasto seleccionado</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <ExpenseForm onSubmit={handleSubmit} defaultValues={expense} isEditing />
      </div>
    </div>
  );
}
