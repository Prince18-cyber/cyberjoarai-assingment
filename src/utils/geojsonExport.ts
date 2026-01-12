import type { MapFeature } from '../types';

/**
 * Export all features as GeoJSON FeatureCollection
 */
export function exportToGeoJSON(features: MapFeature[]): string {
  const featureCollection: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: features.map((feature) => ({
      type: 'Feature',
      id: feature.id,
      geometry: feature.geometry,
      properties: {
        ...feature.properties,
        shapeType: feature.type,
      },
    })),
  };

  return JSON.stringify(featureCollection, null, 2);
}

/**
 * Download GeoJSON as a file
 */
export function downloadGeoJSON(geojson: string, filename: string = 'map-features.geojson'): void {
  const blob = new Blob([geojson], { type: 'application/geo+json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

