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

// --- Categorización inteligente ---

export interface Suggestion {
  category: Category;
  confidence: number; // 0.0 a 1.0
  source: 'rules' | 'model' | 'hybrid';
}

export interface Correction {
  description: string;
  normalizedTokens: string[];
  suggestedCategory: Category;
  correctedCategory: Category;
  timestamp: string;
}

export interface NaiveBayesModel {
  version: 1;
  tokenCounts: Record<string, Record<string, number>>; // category -> token -> count
  docCounts: Record<string, number>; // category -> doc count
  totalDocs: number;
  updatedAt: string;
}
