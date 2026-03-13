'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { Flame, Trophy } from 'lucide-react';
import { useExpenses } from '@/hooks/useExpenses';
import { formatCurrency } from '@/lib/utils';
import { CATEGORY_MAP } from '@/lib/constants';
import { Category } from '@/lib/types';

const CategoryChart = dynamic(() => import('@/components/CategoryChart'), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse bg-slate-100 rounded-xl" />,
});

const MEDAL_COLORS = ['text-yellow-500', 'text-slate-400', 'text-amber-600'];
const MEDAL_LABELS = ['1°', '2°', '3°'];

function LoadingSkeleton() {
  return (
    <div className="space-y-5">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="h-40 animate-pulse bg-slate-100 rounded-2xl" />
      ))}
    </div>
  );
}

export default function MonthlyInsights() {
  const { analytics, expenses, isLoaded } = useExpenses();

  const { budgetStreak, dailyAvg, daysElapsed, daysInMonth } = useMemo(() => {
    const now = new Date();
    const thisMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const thisMonthExpenses = expenses.filter(e => e.date.startsWith(thisMonthStr));

    // Group by day
    const byDay: Record<string, number> = {};
    thisMonthExpenses.forEach(e => {
      byDay[e.date] = (byDay[e.date] || 0) + e.amount;
    });

    const currentDay = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const dailyAvg = currentDay > 0 ? analytics.thisMonthTotal / currentDay : 0;

    // Count consecutive days (backwards from today) where spending <= daily average
    let streak = 0;
    for (let i = 0; i < currentDay; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayTotal = byDay[dateStr] || 0;
      if (dayTotal <= dailyAvg) {
        streak++;
      } else {
        break;
      }
    }

    return { budgetStreak: streak, dailyAvg, daysElapsed: currentDay, daysInMonth };
  }, [expenses, analytics.thisMonthTotal]);

  const top3 = analytics.categoryData.slice(0, 3);
  const maxCatValue = top3[0]?.value ?? 1;

  const now = new Date();
  const monthLabel = now.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });

  const isStreakWarm = budgetStreak >= 3;

  if (!isLoaded) return <LoadingSkeleton />;

  const isEmpty = analytics.thisMonthTotal === 0;

  return (
    <div className="space-y-5">
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">
            Perspectivas Mensuales
          </h1>
          <p className="text-slate-500 text-sm mt-0.5 capitalize">{monthLabel}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total del mes</p>
          <p className="text-xl font-bold text-indigo-600">
            {formatCurrency(analytics.thisMonthTotal)}
          </p>
        </div>
      </div>

      {/* ── Donut chart ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-700">Gastos por Categoría</h2>
        <p className="text-xs text-slate-400 mb-4">Distribución del mes actual</p>
        {isEmpty ? (
          <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
            Sin gastos registrados este mes
          </div>
        ) : (
          <CategoryChart data={analytics.categoryData} />
        )}
      </div>

      {/* ── Top 3 categories ────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-base font-semibold text-slate-700">Top 3 Categorías</h2>
        <p className="text-xs text-slate-400 mb-4">Donde más gastaste este mes</p>

        {isEmpty || top3.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-slate-400 text-sm">
            Sin datos disponibles
          </div>
        ) : (
          <div className="space-y-4">
            {top3.map((cat, i) => {
              const catInfo = CATEGORY_MAP[cat.name as Category];
              const barWidth = maxCatValue > 0 ? (cat.value / maxCatValue) * 100 : 0;
              return (
                <div key={cat.name} className="flex items-center gap-3">
                  <span
                    className={`text-base font-bold w-6 text-center flex-shrink-0 ${MEDAL_COLORS[i]}`}
                  >
                    {MEDAL_LABELS[i]}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-700 flex items-center gap-1">
                        {catInfo?.emoji} {cat.name}
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                        {formatCurrency(cat.value)}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${barWidth}%`, backgroundColor: cat.color }}
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {cat.percentage.toFixed(1)}% del total
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Budget Streak ────────────────────────────────────── */}
      <div
        className="rounded-2xl border-2 border-dashed p-5 flex items-center gap-4 transition-colors"
        style={{
          background: isStreakWarm
            ? 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)'
            : '#f8fafc',
          borderColor: isStreakWarm ? '#f59e0b' : '#e2e8f0',
        }}
      >
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 transition-colors"
          style={{ background: isStreakWarm ? '#f59e0b' : '#e2e8f0' }}
        >
          <Flame
            className="w-7 h-7"
            style={{ color: isStreakWarm ? '#fff' : '#94a3b8' }}
          />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-0.5">
            Racha de Presupuesto
          </p>
          <p className="text-3xl font-bold text-slate-800 leading-none">
            {budgetStreak}
            <span className="text-base font-normal text-slate-500 ml-1.5">días</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {budgetStreak === 0
              ? 'Sin racha activa — ¡intenta gastar menos hoy!'
              : budgetStreak === 1
              ? 'Buen comienzo, ¡sigue así!'
              : budgetStreak < 5
              ? '¡Vas bien! Mantén el ritmo'
              : '¡Excelente control del presupuesto!'}
          </p>
        </div>

        {budgetStreak >= 7 && (
          <Trophy className="w-6 h-6 text-amber-500 flex-shrink-0" />
        )}
      </div>

      {/* ── Daily average hint ───────────────────────────────── */}
      {!isEmpty && (
        <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-indigo-400 uppercase tracking-wide">Promedio diario</p>
            <p className="text-lg font-semibold text-indigo-700">{formatCurrency(dailyAvg)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-indigo-400 uppercase tracking-wide">Días transcurridos</p>
            <p className="text-lg font-semibold text-indigo-700">
              {daysElapsed} de {daysInMonth}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
