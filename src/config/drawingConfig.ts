import type { DrawingConfig } from '../types';

/**
 * Dynamic configuration for maximum shapes per type.
 * Easily adjustable - modify these values to change limits.
 */
export const DRAWING_CONFIG: DrawingConfig = {
  maxPolygons: 10,
  maxRectangles: 5,
  maxCircles: 5,
  maxLineStrings: 20, // LineStrings have higher limit as they don't have overlap constraints
};

