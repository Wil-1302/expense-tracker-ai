import { Category, NaiveBayesModel, Suggestion } from './types';
import { KEYWORD_RULES, PHRASE_RULES } from './categorizationRules';

// ─── Constantes ───────────────────────────────────────────────────────────────

/** Mínimo de documentos en el modelo para activar Naive Bayes. */
const MIN_DOCS_FOR_MODEL = 15;

/** Umbral de confianza mínima para emitir una sugerencia. */
const CONFIDENCE_THRESHOLD = 0.65;

/** Suavizado de Laplace para Naive Bayes. */
const LAPLACE_ALPHA = 1;

/** Palabras que no aportan información para categorizar. */
const STOPWORDS = new Set([
  'de', 'la', 'el', 'en', 'un', 'una', 'con', 'por', 'para', 'al', 'del',
  'los', 'las', 'unos', 'unas', 'es', 'son', 'fue', 'mi', 'tu', 'su',
  'me', 'te', 'se', 'le', 'lo', 'nos', 'les', 'si', 'no', 'ni', 'ya',
  'a', 'e', 'o', 'y', 'que', 'mas', 'muy', 'tan', 'hay', 'the', 'and',
  'of', 'to', 'in', 'for', 'on', 'at', 'by',
]);

const ALL_CATEGORIES: Category[] = [
  'Comida', 'Transporte', 'Entretenimiento', 'Compras', 'Facturas', 'Otro',
];

// ─── Normalización de texto ───────────────────────────────────────────────────

/**
 * Normaliza texto para comparación: minúsculas, sin acentos, sin especiales.
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quitar diacríticos (acentos, ñ → n, etc.)
    .replace(/[^a-z0-9\s]/g, ' ')   // solo alfanuméricos y espacios
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extrae tokens significativos de texto normalizado.
 */
export function extractTokens(normalized: string): string[] {
  return normalized
    .split(' ')
    .filter(t => t.length >= 2 && !STOPWORDS.has(t));
}

// ─── Motor de reglas ──────────────────────────────────────────────────────────

/**
 * Aplica reglas de frases y keywords al texto normalizado.
 * Las frases tienen prioridad sobre keywords individuales.
 * Retorna null si no hay match con confianza suficiente.
 */
export function applyRules(normalized: string, tokens: string[]): Suggestion | null {
  // 1. Buscar frases compuestas (mayor prioridad)
  for (const { phrase, category } of PHRASE_RULES) {
    if (normalized.includes(phrase)) {
      return { category, confidence: 0.92, source: 'rules' };
    }
  }

  // 2. Buscar keywords individuales — contar votos por categoría
  const votes: Record<string, number> = {};
  for (const token of tokens) {
    const cat = KEYWORD_RULES[token];
    if (cat) {
      votes[cat] = (votes[cat] ?? 0) + 1;
    }
  }

  const entries = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;

  const [topCat, topVotes] = entries[0];
  const totalVotes = entries.reduce((s, [, v]) => s + v, 0);

  // Confianza proporcional a la fracción de votos de la categoría ganadora
  const confidence = 0.70 + 0.15 * (topVotes / totalVotes);

  return {
    category: topCat as Category,
    confidence: Math.min(confidence, 0.90),
    source: 'rules',
  };
}

// ─── Naive Bayes ──────────────────────────────────────────────────────────────

/** Crea un modelo vacío listo para entrenarse. */
export function createEmptyModel(): NaiveBayesModel {
  const tokenCounts: Record<string, Record<string, number>> = {};
  const docCounts: Record<string, number> = {};
  for (const cat of ALL_CATEGORIES) {
    tokenCounts[cat] = {};
    docCounts[cat] = 0;
  }
  return { version: 1, tokenCounts, docCounts, totalDocs: 0, updatedAt: new Date().toISOString() };
}

/**
 * Entrena el modelo con un nuevo ejemplo (inmutable: devuelve modelo nuevo).
 */
export function trainModel(
  model: NaiveBayesModel,
  tokens: string[],
  category: Category,
): NaiveBayesModel {
  const tokenCounts = { ...model.tokenCounts };
  const catTokens = { ...tokenCounts[category] };

  for (const token of tokens) {
    catTokens[token] = (catTokens[token] ?? 0) + 1;
  }

  tokenCounts[category] = catTokens;

  return {
    ...model,
    tokenCounts,
    docCounts: { ...model.docCounts, [category]: (model.docCounts[category] ?? 0) + 1 },
    totalDocs: model.totalDocs + 1,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Clasifica tokens con Naive Bayes multinomial + suavizado de Laplace.
 * Devuelve scores (log-probabilidad) por categoría, de mayor a menor.
 */
export function classify(
  model: NaiveBayesModel,
  tokens: string[],
): Array<{ category: Category; score: number }> {
  if (model.totalDocs === 0 || tokens.length === 0) return [];

  // Tamaño del vocabulario global (para Laplace)
  const vocab = new Set<string>();
  for (const cat of ALL_CATEGORIES) {
    for (const t of Object.keys(model.tokenCounts[cat] ?? {})) {
      vocab.add(t);
    }
  }
  const vocabSize = vocab.size || 1;

  const scores = ALL_CATEGORIES.map(cat => {
    const docCount = model.docCounts[cat] ?? 0;
    if (docCount === 0) return { category: cat, score: -Infinity };

    // Log prior
    const logPrior = Math.log(docCount / model.totalDocs);

    // Log likelihood con Laplace smoothing
    const catCounts = model.tokenCounts[cat] ?? {};
    const totalTokensInCat = Object.values(catCounts).reduce((s, v) => s + v, 0);
    const denominator = totalTokensInCat + LAPLACE_ALPHA * vocabSize;

    let logLikelihood = 0;
    for (const token of tokens) {
      const count = catCounts[token] ?? 0;
      logLikelihood += Math.log((count + LAPLACE_ALPHA) / denominator);
    }

    return { category: cat, score: logPrior + logLikelihood };
  });

  return scores.sort((a, b) => b.score - a.score);
}

/**
 * Convierte log-scores a confianza [0,1] con softmax.
 */
function softmaxConfidence(scores: Array<{ category: Category; score: number }>): number {
  if (scores.length === 0) return 0;

  const validScores = scores.filter(s => isFinite(s.score));
  if (validScores.length === 0) return 0;

  const maxScore = validScores[0].score;
  const exps = validScores.map(s => Math.exp(s.score - maxScore));
  const sumExps = exps.reduce((a, b) => a + b, 0);

  return exps[0] / sumExps;
}

// ─── Función principal ────────────────────────────────────────────────────────

/**
 * Sugiere una categoría para la descripción dada.
 * Combina reglas + Naive Bayes personal cuando hay datos suficientes.
 * Retorna null si la confianza está por debajo del umbral.
 */
export function suggestCategory(
  description: string,
  model: NaiveBayesModel,
): Suggestion | null {
  try {
    if (!description || description.trim().length < 3) return null;

    const normalized = normalizeText(description);
    const tokens = extractTokens(normalized);

    if (tokens.length === 0) return null;

    const ruleResult = applyRules(normalized, tokens);
    const modelActive = model.totalDocs >= MIN_DOCS_FOR_MODEL;

    // Solo reglas (modelo sin datos suficientes)
    if (!modelActive) {
      if (!ruleResult) return null;
      if (ruleResult.confidence < CONFIDENCE_THRESHOLD) return null;
      return ruleResult;
    }

    // Modelo + reglas
    const modelScores = classify(model, tokens);
    if (modelScores.length === 0) {
      if (!ruleResult || ruleResult.confidence < CONFIDENCE_THRESHOLD) return null;
      return ruleResult;
    }

    const modelConfidence = softmaxConfidence(modelScores);
    const modelCategory = modelScores[0].category;

    // Peso del modelo crece con la cantidad de datos
    const modelWeight = model.totalDocs >= 50 ? 0.60 : 0.40;
    const rulesWeight = 1 - modelWeight;

    if (ruleResult) {
      // Combinar: si ambos coinciden → alta confianza
      if (ruleResult.category === modelCategory) {
        const combined = rulesWeight * ruleResult.confidence + modelWeight * modelConfidence;
        if (combined < CONFIDENCE_THRESHOLD) return null;
        return { category: ruleResult.category, confidence: combined, source: 'hybrid' };
      }

      // Discrepan: tomar el que tiene mayor score ponderado
      const ruleScore = rulesWeight * ruleResult.confidence;
      const modelScore = modelWeight * modelConfidence;

      const winner = ruleScore >= modelScore ? ruleResult.category : modelCategory;
      const confidence = Math.max(ruleScore, modelScore);

      if (confidence < CONFIDENCE_THRESHOLD) return null;
      return { category: winner, confidence, source: 'hybrid' };
    }

    // Solo modelo
    if (modelConfidence < CONFIDENCE_THRESHOLD) return null;
    return { category: modelCategory, confidence: modelConfidence, source: 'model' };
  } catch {
    return null;
  }
}
