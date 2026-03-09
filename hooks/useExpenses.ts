'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Expense, Category, ExpenseFilter } from '@/lib/types';
import { getExpenses, saveExpenses } from '@/lib/storage';
import { generateId, getTodayString } from '@/lib/utils';
import { CATEGORY_MAP } from '@/lib/constants';

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loaded = getExpenses();
    setExpenses(loaded.sort((a, b) => b.date.localeCompare(a.date)));
    setIsLoaded(true);
  }, []);

  const addExpense = useCallback((data: Omit<Expense, 'id' | 'createdAt'>): Expense => {
    const expense: Expense = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    setExpenses(prev => {
      const updated = [expense, ...prev].sort((a, b) => b.date.localeCompare(a.date));
      saveExpenses(updated);
      return updated;
    });
    return expense;
  }, []);

  const updateExpense = useCallback((id: string, data: Omit<Expense, 'id' | 'createdAt'>): void => {
    setExpenses(prev => {
      const updated = prev
        .map(e => (e.id === id ? { ...e, ...data } : e))
        .sort((a, b) => b.date.localeCompare(a.date));
      saveExpenses(updated);
      return updated;
    });
  }, []);

  const deleteExpense = useCallback((id: string): void => {
    setExpenses(prev => {
      const updated = prev.filter(e => e.id !== id);
      saveExpenses(updated);
      return updated;
    });
  }, []);

  const getExpenseById = useCallback(
    (id: string): Expense | undefined => expenses.find(e => e.id === id),
    [expenses]
  );

  const getFilteredExpenses = useCallback(
    (filter: ExpenseFilter): Expense[] => {
      return expenses.filter(expense => {
        if (filter.startDate && expense.date < filter.startDate) return false;
        if (filter.endDate && expense.date > filter.endDate) return false;
        if (filter.category && filter.category !== 'Todas' && expense.category !== filter.category) return false;
        if (filter.searchQuery) {
          const q = filter.searchQuery.toLowerCase();
          if (!expense.description.toLowerCase().includes(q)) return false;
        }
        return true;
      });
    },
    [expenses]
  );

  const analytics = useMemo(() => {
    const now = new Date();
    const thisMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const thisMonthTotal = expenses
      .filter(e => e.date.startsWith(thisMonthStr))
      .reduce((s, e) => s + e.amount, 0);
    const lastMonthTotal = expenses
      .filter(e => e.date.startsWith(lastMonthStr))
      .reduce((s, e) => s + e.amount, 0);

    // Category breakdown
    const categoryTotals: Record<string, number> = {};
    expenses.forEach(e => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });
    const categoryData = Object.entries(categoryTotals)
      .map(([cat, value]) => ({
        name: cat,
        value,
        color: CATEGORY_MAP[cat as Category]?.color ?? '#6b7280',
        emoji: CATEGORY_MAP[cat as Category]?.emoji ?? '📦',
        percentage: total > 0 ? (value / total) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);

    // Monthly data for last 6 months
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthTotal = expenses
        .filter(e => e.date.startsWith(mStr))
        .reduce((s, e) => s + e.amount, 0);
      monthlyData.push({
        month: d.toLocaleDateString('es-MX', { month: 'short' }),
        total: monthTotal,
      });
    }

    return {
      total,
      thisMonthTotal,
      lastMonthTotal,
      count: expenses.length,
      categoryData,
      monthlyData,
      recentExpenses: expenses.slice(0, 5),
    };
  }, [expenses]);

  return {
    expenses,
    isLoaded,
    addExpense,
    updateExpense,
    deleteExpense,
    getExpenseById,
    getFilteredExpenses,
    analytics,
  };
}
