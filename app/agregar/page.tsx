'use client';

import { useRouter } from 'next/navigation';
import { PlusCircle } from 'lucide-react';
import { useExpenses } from '@/hooks/useExpenses';
import ExpenseForm from '@/components/ExpenseForm';
import { Expense } from '@/lib/types';

export default function AgregarPage() {
  const router = useRouter();
  const { addExpense } = useExpenses();

  const handleSubmit = (data: Omit<Expense, 'id' | 'createdAt'>) => {
    addExpense(data);
    router.push('/gastos');
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <div className="bg-indigo-100 p-2 rounded-lg">
            <PlusCircle className="w-5 h-5 text-indigo-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Agregar Gasto</h1>
        </div>
        <p className="text-slate-500 text-sm mt-1">Registra un nuevo gasto en tu historial</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <ExpenseForm onSubmit={handleSubmit} />
      </div>
    </div>
  );
}
