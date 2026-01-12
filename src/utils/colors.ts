/**
 * Color palette for drawn features
 */
export const FEATURE_COLORS = [
  '#3B82F6', // Blue
  '#EF4444', // Red
  '#10B981', // Green
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
];

/**
 * Get a color based on feature index
 */
export const getColorForFeature = (index: number): string => {
  return FEATURE_COLORS[index % FEATURE_COLORS.length];
};

