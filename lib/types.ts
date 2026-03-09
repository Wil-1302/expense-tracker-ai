export type Category = 'Comida' | 'Transporte' | 'Entretenimiento' | 'Compras' | 'Facturas' | 'Otro';

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  category: Category;
  description: string;
  createdAt: string;
}

export interface ExpenseFilter {
  startDate?: string;
  endDate?: string;
  category?: Category | 'Todas';
  searchQuery?: string;
}

export interface CategoryInfo {
  label: Category;
  color: string;
  bgColor: string;
  textColor: string;
  emoji: string;
}
