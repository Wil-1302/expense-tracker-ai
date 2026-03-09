import { Expense, Category } from './types';
import { generateId } from './utils';

const STORAGE_KEY = 'gastos_tracker_v1';

function generateSampleData(): Expense[] {
  const now = new Date();
  const samples: Omit<Expense, 'id' | 'createdAt'>[] = [];

  const monthOffsets = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2];
  const dayOffsets = [2, 4, 5, 7, 9, 12, 15, 1, 3, 6, 10, 14, 18, 2, 5, 8, 11, 15, 20, 25];
  const sampleExpenses: Array<{ amount: number; category: Category; description: string }> = [
    { amount: 85, category: 'Comida', description: 'Desayuno en café' },
    { amount: 320, category: 'Compras', description: 'Ropa nueva' },
    { amount: 45, category: 'Transporte', description: 'Uber al trabajo' },
    { amount: 1200, category: 'Facturas', description: 'Factura de luz' },
    { amount: 250, category: 'Entretenimiento', description: 'Cine y palomitas' },
    { amount: 180, category: 'Comida', description: 'Supermercado semanal' },
    { amount: 90, category: 'Transporte', description: 'Gasolina' },
    { amount: 450, category: 'Facturas', description: 'Internet mensual' },
    { amount: 130, category: 'Comida', description: 'Restaurante con amigos' },
    { amount: 680, category: 'Compras', description: 'Zapatos deportivos' },
    { amount: 55, category: 'Transporte', description: 'Taxi al aeropuerto' },
    { amount: 350, category: 'Entretenimiento', description: 'Concierto de música' },
    { amount: 95, category: 'Comida', description: 'Comida rápida' },
    { amount: 2500, category: 'Facturas', description: 'Renta mensual' },
    { amount: 160, category: 'Compras', description: 'Libros y papelería' },
    { amount: 75, category: 'Comida', description: 'Café y snacks' },
    { amount: 200, category: 'Entretenimiento', description: 'Suscripciones streaming' },
    { amount: 110, category: 'Transporte', description: 'Mantenimiento coche' },
    { amount: 420, category: 'Compras', description: 'Electrodoméstico menor' },
    { amount: 65, category: 'Otro', description: 'Farmacia' },
  ];

  sampleExpenses.forEach((expense, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - monthOffsets[i], dayOffsets[i]);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    samples.push({ ...expense, date: dateStr });
  });

  return samples.map(s => ({
    ...s,
    id: generateId(),
    createdAt: new Date().toISOString(),
  }));
}

export function getExpenses(): Expense[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) return JSON.parse(data) as Expense[];
    // Seed sample data on first load
    const sample = generateSampleData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sample));
    return sample;
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: Expense[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}
