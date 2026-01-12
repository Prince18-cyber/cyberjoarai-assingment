import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { MapFeature } from '../../types';
import { getColorForFeature } from '../../utils/colors';

interface FeatureRendererProps {
  features: MapFeature[];
}

export function FeatureRenderer({ features }: FeatureRendererProps) {
  const map = useMap();
  const layersRef = useRef<L.Layer[]>([]);

  useEffect(() => {
    // Clear existing layers
    layersRef.current.forEach((layer) => map.removeLayer(layer));
    layersRef.current = [];

    // Render each feature
    features.forEach((feature, index) => {
      const color = getColorForFeature(index);
      
      try {
        let layer: L.Layer | null = null;

        switch (feature.geometry.type) {
          case 'Polygon':
            const polygonCoords = (feature.geometry as GeoJSON.Polygon).coordinates[0].map(
              (coord) => [coord[1], coord[0]] as [number, number]
            );
            layer = L.polygon(polygonCoords, {
              color,
              fillColor: color,
              fillOpacity: 0.3,
              weight: 2,
            });
            break;

          case 'LineString':
            const lineCoords = (feature.geometry as GeoJSON.LineString).coordinates.map(
              (coord) => [coord[1], coord[0]] as [number, number]
            );
            layer = L.polyline(lineCoords, {
              color,
              weight: 3,
              opacity: 0.8,
            });
            break;

          default:
            console.warn('Unsupported geometry type:', feature.geometry.type);
        }
        
        // Note: Circle and Rectangle are stored as Polygons, so they're handled by the Polygon case above

        if (layer) {
          // Add popup with feature info
          layer.bindPopup(`
            <div>
              <strong>${feature.properties.name}</strong><br/>
              Type: ${feature.type}<br/>
              Created: ${new Date(feature.properties.createdAt).toLocaleString()}
            </div>
          `);
          layer.addTo(map);
          layersRef.current.push(layer);
        }
      } catch (error) {
        console.error('Error rendering feature:', error);
      }
    });

    return () => {
      // Cleanup
      layersRef.current.forEach((layer: L.Layer) => map.removeLayer(layer));
    };
  }, [map, features]);

  return null;
}

