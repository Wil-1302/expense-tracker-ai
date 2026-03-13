import { NaiveBayesModel, Correction } from './types';
import { createEmptyModel } from './categorization';

const MODEL_KEY = 'gastos_cat_model_v1';
const CORRECTIONS_KEY = 'gastos_cat_corrections_v1';
const MAX_CORRECTIONS = 500;

// ─── Validación ───────────────────────────────────────────────────────────────

function isValidModel(data: unknown): data is NaiveBayesModel {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as NaiveBayesModel).version === 1 &&
    typeof (data as NaiveBayesModel).totalDocs === 'number' &&
    typeof (data as NaiveBayesModel).tokenCounts === 'object' &&
    typeof (data as NaiveBayesModel).docCounts === 'object'
  );
}

// ─── Modelo ───────────────────────────────────────────────────────────────────

export function loadModel(): NaiveBayesModel {
  if (typeof window === 'undefined') return createEmptyModel();
  try {
    const raw = localStorage.getItem(MODEL_KEY);
    if (!raw) return createEmptyModel();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidModel(parsed)) return createEmptyModel();
    return parsed;
  } catch {
    return createEmptyModel();
  }
}

export function saveModel(model: NaiveBayesModel): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MODEL_KEY, JSON.stringify(model));
  } catch {
    // QuotaExceededError u otro error: degradar silenciosamente
  }
}

export function resetModel(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(MODEL_KEY);
    localStorage.removeItem(CORRECTIONS_KEY);
  } catch {
    // silencioso
  }
}

// ─── Correcciones ─────────────────────────────────────────────────────────────

export function loadCorrections(): Correction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CORRECTIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Correction[];
  } catch {
    return [];
  }
}

export function appendCorrection(correction: Correction): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadCorrections();
    const updated = [...existing, correction];
    // Mantener solo las últimas MAX_CORRECTIONS
    const trimmed = updated.length > MAX_CORRECTIONS
      ? updated.slice(updated.length - MAX_CORRECTIONS)
      : updated;
    localStorage.setItem(CORRECTIONS_KEY, JSON.stringify(trimmed));
  } catch {
    // silencioso
  }
}
