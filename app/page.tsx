'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { PlusCircle, ArrowRight } from 'lucide-react';
import { useExpenses } from '@/hooks/useExpenses';
import SummaryCards from '@/components/SummaryCards';
import { formatCurrency, formatDateShort } from '@/lib/utils';
import { CATEGORY_MAP } from '@/lib/constants';

const CategoryChart = dynamic(() => import('@/components/CategoryChart'), { ssr: false });
const MonthlyChart = dynamic(() => import('@/components/MonthlyChart'), { ssr: false });

export default function Dashboard() {
  const { analytics, isLoaded } = useExpenses();

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panel de Control</h1>
          <p className="text-slate-500 text-sm mt-0.5">Resumen de tus finanzas personales</p>
        </div>
        <Link
          href="/agregar"
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Agregar Gasto</span>
        </Link>
      </div>

      {/* Summary Cards */}
      <SummaryCards
        total={analytics.total}
        thisMonthTotal={analytics.thisMonthTotal}
        lastMonthTotal={analytics.lastMonthTotal}
        count={analytics.count}
      />

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Gastos por Categoría</h2>
          <CategoryChart data={analytics.categoryData} />
        </div>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Tendencia Mensual</h2>
          <MonthlyChart data={analytics.monthlyData} />
        </div>
      </div>

      {/* Category breakdown list */}
      {analytics.categoryData.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Desglose por Categoría</h2>
          <div className="space-y-3">
            {analytics.categoryData.map(cat => (
              <div key={cat.name} className="flex items-center gap-3">
                <span className="text-xl">{cat.emoji}</span>
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium text-slate-700">{cat.name}</span>
                    <span className="text-sm font-bold text-slate-800">{formatCurrency(cat.value)}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
                <span className="text-xs text-slate-400 w-10 text-right">{cat.percentage.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent expenses */}
      {analytics.recentExpenses.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-800">Gastos Recientes</h2>
            <Link
              href="/gastos"
              className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
            >
              Ver todos <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {analytics.recentExpenses.map(expense => {
              const catInfo = CATEGORY_MAP[expense.category];
              return (
                <div key={expense.id} className="flex items-center gap-3 py-3">
                  <span className="text-2xl">{catInfo?.emoji ?? '📦'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{expense.description}</p>
                    <p className="text-xs text-slate-400">{formatDateShort(expense.date)}</p>
                  </div>
                  <p className="text-sm font-bold text-slate-800">{formatCurrency(expense.amount)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
