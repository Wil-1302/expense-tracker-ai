import { Category, CategoryInfo } from './types';

export const CATEGORIES: CategoryInfo[] = [
  { label: 'Comida', color: '#f97316', bgColor: 'bg-orange-100', textColor: 'text-orange-700', emoji: '🍽️' },
  { label: 'Transporte', color: '#3b82f6', bgColor: 'bg-blue-100', textColor: 'text-blue-700', emoji: '🚗' },
  { label: 'Entretenimiento', color: '#8b5cf6', bgColor: 'bg-purple-100', textColor: 'text-purple-700', emoji: '🎬' },
  { label: 'Compras', color: '#ec4899', bgColor: 'bg-pink-100', textColor: 'text-pink-700', emoji: '🛍️' },
  { label: 'Facturas', color: '#ef4444', bgColor: 'bg-red-100', textColor: 'text-red-700', emoji: '📄' },
  { label: 'Otro', color: '#6b7280', bgColor: 'bg-gray-100', textColor: 'text-gray-700', emoji: '📦' },
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map(c => [c.label, c])
) as Record<Category, CategoryInfo>;
