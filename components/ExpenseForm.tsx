'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { CATEGORIES } from '@/lib/constants';
import { getTodayString, formatCurrency } from '@/lib/utils';
import { Expense, Suggestion } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useCategorization } from '@/hooks/useCategorization';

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
  const { suggestCategory, recordCorrection, reinforceCategory } = useCategorization();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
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
  const description = watch('description');
  const currentCategory = watch('category');

  // Estado de sugerencia activa (visible en la UI)
  const [activeSuggestion, setActiveSuggestion] = useState<Suggestion | null>(null);

  // Timer del debounce
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Evita procesar la descripción inicial en modo edición
  const isFirstRender = useRef(true);

  // ── Efecto: sugerir categoría al escribir ──────────────────────────────────
  useEffect(() => {
    // Saltar el render inicial (especialmente importante en modo edición)
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!description || description.trim().length < 3) {
      setActiveSuggestion(null);
      return;
    }

    debounceRef.current = setTimeout(() => {
      const suggestion = suggestCategory(description);
      if (suggestion) {
        setValue('category', suggestion.category, { shouldValidate: false });
        setActiveSuggestion(suggestion);
      } else {
        setActiveSuggestion(null);
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [description]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Efecto: detectar corrección manual del usuario ─────────────────────────
  useEffect(() => {
    if (!activeSuggestion) return;
    if (currentCategory === activeSuggestion.category) return;

    // El usuario cambió la categoría respecto a la sugerida → registrar corrección
    recordCorrection(description, activeSuggestion.category, currentCategory);
    setActiveSuggestion(null);
  }, [currentCategory]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleFormSubmit = (data: FormValues) => {
    // Si había sugerencia activa y el usuario no la cambió → reforzar
    if (activeSuggestion && currentCategory === activeSuggestion.category) {
      reinforceCategory(data.description.trim(), currentCategory);
    }

    // Limpiar sugerencia antes del reset para evitar correcciones fantasma
    setActiveSuggestion(null);

    onSubmit({
      description: data.description.trim(),
      amount: Number(data.amount),
      category: data.category,
      date: data.date,
    });

    if (!isEditing) {
      isFirstRender.current = true; // siguiente render es "inicial" tras reset
      reset({
        description: '',
        amount: '',
        category: 'Comida',
        date: getTodayString(),
      });
    }
  };

  // ── Helpers de badge ───────────────────────────────────────────────────────
  const isHighConfidence = activeSuggestion !== null && activeSuggestion.confidence >= 0.82;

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
            activeSuggestion
              ? isHighConfidence
                ? 'border-emerald-300 ring-1 ring-emerald-200'
                : 'border-slate-300'
              : errors.category
                ? 'border-red-300'
                : 'border-slate-200 hover:border-slate-300'
          )}
        >
          {CATEGORIES.map(cat => (
            <option key={cat.label} value={cat.label}>
              {cat.emoji} {cat.label}
            </option>
          ))}
        </select>

        {/* Badge de sugerencia */}
        {activeSuggestion && (
          <p className={cn(
            'mt-1.5 text-xs font-medium flex items-center gap-1',
            isHighConfidence ? 'text-emerald-600' : 'text-slate-400'
          )}>
            {isHighConfidence ? '✨' : '~'}{' '}
            {isHighConfidence
              ? 'Sugerido automáticamente · ¿No es correcto? Cámbialo'
              : 'Sugerencia · Puedes cambiarlo'}
          </p>
        )}

        {errors.category && !activeSuggestion && (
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
