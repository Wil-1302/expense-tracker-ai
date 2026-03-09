'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, Filter, Download, Pencil, Trash2, ChevronDown } from 'lucide-react';
import { Expense, Category, ExpenseFilter } from '@/lib/types';
import { CATEGORIES, CATEGORY_MAP } from '@/lib/constants';
import { formatCurrency, formatDateShort, exportToCSV, cn } from '@/lib/utils';
import DeleteModal from './DeleteModal';

interface Props {
  expenses: Expense[];
  onDelete: (id: string) => void;
  getFiltered: (filter: ExpenseFilter) => Expense[];
}

export default function ExpenseList({ expenses, onDelete, getFiltered }: Props) {
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState<Category | 'Todas'>('Todas');
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const filtered = getFiltered({ searchQuery: search, startDate, endDate, category });

  const handleExport = () => {
    exportToCSV(filtered);
  };

  const clearFilters = () => {
    setSearch('');
    setStartDate('');
    setEndDate('');
    setCategory('Todas');
  };

  const hasActiveFilters = search || startDate || endDate || category !== 'Todas';

  return (
    <div className="space-y-4">
      {/* Search and filters bar */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar gastos..."
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <button
            onClick={() => setShowFilters(v => !v)}
            className={cn(
              'flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors',
              showFilters ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Filtros</span>
            {hasActiveFilters && <span className="w-2 h-2 bg-indigo-500 rounded-full" />}
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            title="Exportar a CSV"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">CSV</span>
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Desde</label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Hasta</label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Categoría</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as Category | 'Todas')}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                <option value="Todas">Todas las categorías</option>
                {CATEGORIES.map(c => (
                  <option key={c.label} value={c.label}>{c.emoji} {c.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <button onClick={clearFilters} className="text-xs text-indigo-500 hover:text-indigo-700 font-medium">
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-slate-500">
          {filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'}
        </p>
        <p className="text-sm font-semibold text-slate-700">
          Total: {formatCurrency(filtered.reduce((s, e) => s + e.amount, 0))}
        </p>
      </div>

      {/* Expense rows */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-12 text-center">
          <p className="text-slate-400 text-lg mb-1">Sin resultados</p>
          <p className="text-slate-300 text-sm">Intenta cambiar los filtros de búsqueda</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm divide-y divide-slate-50">
          {filtered.map(expense => {
            const catInfo = CATEGORY_MAP[expense.category];
            return (
              <div
                key={expense.id}
                className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50/60 transition-colors group"
              >
                <span className="text-2xl flex-shrink-0">{catInfo?.emoji ?? '📦'}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 truncate text-sm">{expense.description}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-400">{formatDateShort(expense.date)}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${catInfo?.bgColor} ${catInfo?.textColor}`}>
                      {expense.category}
                    </span>
                  </div>
                </div>
                <p className="font-bold text-slate-900 text-sm flex-shrink-0">
                  {formatCurrency(expense.amount)}
                </p>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <Link
                    href={`/editar/${expense.id}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => setDeleteTarget(expense)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeleteModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && onDelete(deleteTarget.id)}
        description={deleteTarget?.description ?? ''}
      />
    </div>
  );
}
