'use client';

import { useRef, useEffect, useCallback } from 'react';
import { Category, NaiveBayesModel, Suggestion } from '@/lib/types';
import {
  createEmptyModel,
  trainModel,
  suggestCategory as computeSuggestion,
  normalizeText,
  extractTokens,
} from '@/lib/categorization';
import {
  loadModel,
  saveModel,
  appendCorrection,
} from '@/lib/categorizationStorage';

export function useCategorization() {
  // El modelo vive en un ref: actualizarlo no provoca re-renders del formulario.
  const modelRef = useRef<NaiveBayesModel>(createEmptyModel());

  // Cargar modelo persistido al montar.
  useEffect(() => {
    modelRef.current = loadModel();
  }, []);

  /**
   * Sugiere una categoría para la descripción dada.
   * Retorna null si la confianza es insuficiente.
   */
  const suggestCategory = useCallback((description: string): Suggestion | null => {
    return computeSuggestion(description, modelRef.current);
  }, []);

  /**
   * Registra una corrección del usuario y actualiza el modelo.
   */
  const recordCorrection = useCallback((
    description: string,
    suggestedCategory: Category,
    correctedCategory: Category,
  ): void => {
    const normalized = normalizeText(description);
    const tokens = extractTokens(normalized);

    // Actualizar modelo en memoria (inmutable)
    const updated = trainModel(modelRef.current, tokens, correctedCategory);
    modelRef.current = updated;

    // Persistir modelo y log de corrección
    saveModel(updated);
    appendCorrection({
      description,
      normalizedTokens: tokens,
      suggestedCategory,
      correctedCategory,
      timestamp: new Date().toISOString(),
    });
  }, []);

  /**
   * Registra explícitamente un gasto que el usuario confirmó sin cambios.
   * Refuerza la categoría elegida en el modelo.
   */
  const reinforceCategory = useCallback((
    description: string,
    category: Category,
  ): void => {
    const normalized = normalizeText(description);
    const tokens = extractTokens(normalized);
    if (tokens.length === 0) return;

    const updated = trainModel(modelRef.current, tokens, category);
    modelRef.current = updated;
    saveModel(updated);
  }, []);

  return { suggestCategory, recordCorrection, reinforceCategory };
}
