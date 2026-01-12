import * as turf from '@turf/turf';
import type { FeatureType, MapFeature } from '../types';

/**
 * Check if a polygon geometry overlaps with existing polygon features
 * Returns true if there's any overlap
 */
export function hasPolygonOverlap(
  newGeometry: GeoJSON.Polygon,
  existingFeatures: MapFeature[]
): boolean {
  const newFeature: GeoJSON.Feature<GeoJSON.Polygon> = {
    type: 'Feature',
    geometry: newGeometry,
    properties: {},
  };
  
  // Filter only polygon-type features (Circle, Rectangle, Polygon)
  const polygonFeatures = existingFeatures.filter((f) =>
    ['Polygon', 'Rectangle', 'Circle'].includes(f.type)
  );

  for (const existing of polygonFeatures) {
    if (existing.geometry.type === 'Polygon') {
      const existingFeature: GeoJSON.Feature<GeoJSON.Polygon> = {
        type: 'Feature',
        geometry: existing.geometry as GeoJSON.Polygon,
        properties: {},
      };
      
      // Check for intersection (overlap)
      try {
        // Check if new polygon fully encloses existing
        const newEnclosesExisting = turf.booleanContains(newFeature, existingFeature);
        if (newEnclosesExisting) {
          throw new Error(
            'Cannot create a polygon that fully encloses another polygon'
          );
        }
        
        // Check if existing fully encloses new
        const existingEnclosesNew = turf.booleanContains(existingFeature, newFeature);
        if (existingEnclosesNew) {
          throw new Error(
            'Cannot create a polygon that is fully enclosed by another polygon'
          );
        }
        
        // Check for intersection (overlap)
        // @ts-ignore - Turf.js types may not match runtime API exactly
        const intersection = turf.intersect(newFeature, existingFeature);
        if (intersection) {
          const intersectionArea = turf.area(intersection);
          
          // If intersection area is significant (not just touching), it's an overlap
          if (intersectionArea > 0.00001) {
            return true;
          }
        }
      } catch (error: any) {
        // If intersect fails, check if it's a containment issue
        if (error.message?.includes('encloses') || error.message?.includes('enclosed')) {
          throw error;
        }
        // Otherwise, assume no intersection
        return false;
      }
    }
  }
  
  return false;
}

/**
 * Auto-trim a polygon to remove overlaps with existing polygons
 * Uses difference operation to subtract overlapping areas
 */
export function trimPolygonOverlap(
  newGeometry: GeoJSON.Polygon,
  existingFeatures: MapFeature[]
): GeoJSON.Polygon {
  let trimmedFeature: GeoJSON.Feature<GeoJSON.Polygon> = {
    type: 'Feature',
    geometry: newGeometry,
    properties: {},
  };
  
  // Filter only polygon-type features
  const polygonFeatures = existingFeatures.filter((f) =>
    ['Polygon', 'Rectangle', 'Circle'].includes(f.type)
  );

  // Subtract each overlapping polygon from the new one
  for (const existing of polygonFeatures) {
    if (existing.geometry.type === 'Polygon') {
      const existingFeature: GeoJSON.Feature<GeoJSON.Polygon> = {
        type: 'Feature',
        geometry: existing.geometry as GeoJSON.Polygon,
        properties: {},
      };
      
      try {
        // Check if there's an intersection
        // @ts-ignore - Turf.js types may not match runtime API exactly
        const intersection = turf.intersect(trimmedFeature, existingFeature);
        if (intersection) {
          // Subtract the existing polygon from the new one
          // @ts-ignore - Turf.js types may not match runtime API exactly
          const difference = turf.difference(trimmedFeature, existingFeature);
          
          if (difference) {
            // If difference results in multiple polygons, take the largest one
            if (difference.geometry.type === 'MultiPolygon') {
              const polygons = (difference.geometry as GeoJSON.MultiPolygon).coordinates;
              // Find the largest polygon
              let largestPolygon: GeoJSON.Feature<GeoJSON.Polygon> | null = null;
              let largestArea = 0;
              
              for (const coords of polygons) {
                const poly: GeoJSON.Feature<GeoJSON.Polygon> = {
                  type: 'Feature',
                  geometry: { type: 'Polygon', coordinates: coords },
                  properties: {},
                };
                const area = turf.area(poly);
                if (area > largestArea) {
                  largestArea = area;
                  largestPolygon = poly;
                }
              }
              
              if (largestPolygon) {
                trimmedFeature = largestPolygon;
              } else {
                // If no valid polygon found, return original
                return newGeometry;
              }
            } else if (difference.geometry.type === 'Polygon') {
              trimmedFeature = difference as GeoJSON.Feature<GeoJSON.Polygon>;
            } else {
              // If difference results in nothing valid, return original
              return newGeometry;
            }
          } else {
            // If difference is null, return original
            return newGeometry;
          }
        }
      } catch (error) {
        // If difference operation fails, continue with next polygon
        console.warn('Error trimming polygon overlap:', error);
      }
    }
  }
  
  return trimmedFeature.geometry as GeoJSON.Polygon;
}

/**
 * Validate if a feature can be added based on constraints
 */
export function canAddFeature(
  type: FeatureType,
  existingFeatures: MapFeature[],
  maxCounts: { [key in FeatureType]: number }
): { canAdd: boolean; reason?: string } {
  const count = existingFeatures.filter((f) => f.type === type).length;
  const maxCount = maxCounts[type];
  
  if (count >= maxCount) {
    return {
      canAdd: false,
      reason: `Maximum ${maxCount} ${type}(s) allowed. Current count: ${count}`,
    };
  }
  
  return { canAdd: true };
}

/**
 * Convert Leaflet LatLng to GeoJSON coordinates
 */
export function latLngToGeoJSON(latlngs: L.LatLng[]): number[][] {
  return latlngs.map((ll) => [ll.lng, ll.lat]);
}

/**
 * Generate a unique ID for features
 */
export function generateFeatureId(type: FeatureType): string {
  return `${type.toLowerCase()}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

