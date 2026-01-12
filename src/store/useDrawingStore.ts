import { create } from 'zustand';
import type { DrawingMode, MapFeature } from '../types';

interface DrawingStore {
  mode: DrawingMode;
  features: MapFeature[];
  error: string | null;
  setMode: (mode: DrawingMode) => void;
  addFeature: (feature: MapFeature) => void;
  removeFeature: (id: string) => void;
  clearFeatures: () => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export const useDrawingStore = create<DrawingStore>((set) => ({
  mode: null,
  features: [],
  error: null,
  setMode: (mode) => set({ mode, error: null }),
  addFeature: (feature) =>
    set((state) => ({
      features: [...state.features, feature],
      mode: null, // Reset mode after adding feature
    })),
  removeFeature: (id) =>
    set((state) => ({
      features: state.features.filter((f) => f.id !== id),
    })),
  clearFeatures: () => set({ features: [] }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
}));

