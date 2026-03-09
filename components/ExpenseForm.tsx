'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { CATEGORIES } from '@/lib/constants';
import { getTodayString, formatCurrency } from '@/lib/utils';
import { Expense } from '@/lib/types';
import { cn } from '@/lib/utils';

const schema = z.object({
  description: z.string().min(1, 'La descripción es obligatoria').max(100, 'Máximo 100 caracteres'),
  amount: z
    .string()
    .min(1, 'El monto es obligatorio')
    .refine(val => !isNaN(Number(val)) && Number(val) > 0, 'Ingresa un monto válido mayor a 0'),
  category: z.enum(['Comida', 'Transporte', 'Entretenimiento', 'Compras', 'Facturas', 'Otro'] as const),
  date: z.string().min(1, 'La fecha es obligatoria'),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  defaultValues?: Expense;
  onSubmit: (data: Omit<Expense, 'id' | 'createdAt'>) => void;
  isEditing?: boolean;
}

export default function ExpenseForm({ defaultValues, onSubmit, isEditing = false }: Props) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      description: defaultValues?.description ?? '',
      amount: defaultValues?.amount?.toString() ?? '',
      category: defaultValues?.category ?? 'Comida',
      date: defaultValues?.date ?? getTodayString(),
    },
  });

  const amountValue = watch('amount');
  const parsedAmount = Number(amountValue);

  const handleFormSubmit = (data: FormValues) => {
    onSubmit({
      description: data.description.trim(),
      amount: Number(data.amount),
      category: data.category,
      date: data.date,
    });
    if (!isEditing) {
      reset({
        description: '',
        amount: '',
        category: 'Comida',
        date: getTodayString(),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Descripción
        </label>
        <input
          {...register('description')}
          type="text"
          placeholder="Ej: Almuerzo en restaurante"
          className={cn(
            'w-full px-4 py-3 rounded-xl border text-slate-800 placeholder-slate-400 transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent',
            errors.description ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white hover:border-slate-300'
          )}
        />
        {errors.description && (
          <p className="mt-1.5 text-sm text-red-500">{errors.description.message}</p>
        )}
      </div>

      {/* Amount */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Monto (MXN)
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">$</span>
          <input
            {...register('amount')}
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            className={cn(
              'w-full pl-8 pr-4 py-3 rounded-xl border text-slate-800 placeholder-slate-400 transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent',
              errors.amount ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white hover:border-slate-300'
            )}
          />
        </div>
        {!isNaN(parsedAmount) && parsedAmount > 0 && (
          <p className="mt-1 text-sm text-slate-400">{formatCurrency(parsedAmount)}</p>
        )}
        {errors.amount && (
          <p className="mt-1.5 text-sm text-red-500">{errors.amount.message}</p>
        )}
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Categoría
        </label>
        <select
          {...register('category')}
          className={cn(
            'w-full px-4 py-3 rounded-xl border text-slate-800 transition-colors bg-white',
            'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent',
            errors.category ? 'border-red-300' : 'border-slate-200 hover:border-slate-300'
          )}
        >
          {CATEGORIES.map(cat => (
            <option key={cat.label} value={cat.label}>
              {cat.emoji} {cat.label}
            </option>
          ))}
        </select>
        {errors.category && (
          <p className="mt-1.5 text-sm text-red-500">{errors.category.message}</p>
        )}
      </div>

      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Fecha
        </label>
        <input
          {...register('date')}
          type="date"
          max={getTodayString()}
          className={cn(
            'w-full px-4 py-3 rounded-xl border text-slate-800 transition-colors bg-white',
            'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent',
            errors.date ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300'
          )}
        />
        {errors.date && (
          <p className="mt-1.5 text-sm text-red-500">{errors.date.message}</p>
        )}
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 px-4 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-60"
        >
          {isEditing ? 'Guardar Cambios' : 'Agregar Gasto'}
        </button>
      </div>
    </form>
  );
}
