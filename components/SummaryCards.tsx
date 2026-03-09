'use client';

import { DollarSign, Calendar, TrendingUp, Receipt } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface Props {
  total: number;
  thisMonthTotal: number;
  lastMonthTotal: number;
  count: number;
}

export default function SummaryCards({ total, thisMonthTotal, lastMonthTotal, count }: Props) {
  const change = lastMonthTotal > 0
    ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100
    : 0;

  const cards = [
    {
      label: 'Total Gastado',
      value: formatCurrency(total),
      icon: DollarSign,
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
      sub: `${count} gasto${count !== 1 ? 's' : ''} en total`,
    },
    {
      label: 'Este Mes',
      value: formatCurrency(thisMonthTotal),
      icon: Calendar,
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
      sub: change !== 0
        ? `${change > 0 ? '+' : ''}${change.toFixed(1)}% vs mes anterior`
        : 'Sin datos del mes anterior',
      subColor: change > 0 ? 'text-red-500' : change < 0 ? 'text-emerald-500' : 'text-slate-400',
    },
    {
      label: 'Mes Anterior',
      value: formatCurrency(lastMonthTotal),
      icon: TrendingUp,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      sub: 'Gasto del mes pasado',
    },
    {
      label: 'Total de Gastos',
      value: count.toString(),
      icon: Receipt,
      iconBg: 'bg-rose-100',
      iconColor: 'text-rose-600',
      sub: 'Transacciones registradas',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(({ label, value, icon: Icon, iconBg, iconColor, sub, subColor }) => (
        <div key={label} className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
          <div className="flex items-start justify-between mb-3">
            <div className={`${iconBg} ${iconColor} p-2.5 rounded-lg`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mb-1">{value}</p>
          <p className="text-sm font-medium text-slate-600 mb-1">{label}</p>
          <p className={`text-xs ${subColor ?? 'text-slate-400'}`}>{sub}</p>
        </div>
      ))}
    </div>
  );
}
