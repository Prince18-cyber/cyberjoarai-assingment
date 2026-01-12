import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import * as turf from '@turf/turf';
// Import leaflet-draw to add Draw to L namespace
import 'leaflet-draw';
import { useDrawingStore } from '../../store/useDrawingStore';
import { DRAWING_CONFIG } from '../../config/drawingConfig';
import {
  canAddFeature,
  generateFeatureId,
  trimPolygonOverlap,
  hasPolygonOverlap,
} from '../../utils/spatialOperations';
import { getColorForFeature } from '../../utils/colors';
import type { FeatureType } from '../../types';

export function DrawingHandler() {
  const map = useMap();
  const { mode, features, setMode, addFeature, setError, clearError } = useDrawingStore();
  const drawHandlerRef = useRef<any>(null);
  const handlersRef = useRef<{ created: any; stopped: any } | null>(null);

  useEffect(() => {
    // Ensure leaflet-draw is loaded
    if (typeof (L as any).Draw === 'undefined') {
      console.error('Leaflet Draw is not loaded. Make sure leaflet-draw is installed.');
      setError('Drawing tools failed to load. Please refresh the page.');
      return;
    }

    if (!mode) {
      // Disable any active drawing
      if (drawHandlerRef.current) {
        try {
          drawHandlerRef.current.disable();
        } catch (e) {
          // Ignore errors
        }
        drawHandlerRef.current = null;
      }
      return;
    }

    // Clear any existing draw handler
    if (drawHandlerRef.current) {
      try {
        drawHandlerRef.current.disable();
      } catch (e) {
        // Ignore cleanup errors
      }
      drawHandlerRef.current = null;
    }

    // Get Draw and DrawEvent references once
    const Draw = (L as any).Draw;
    const DrawEvent = Draw?.Event;
    
    if (!Draw || !DrawEvent) {
      console.error('L.Draw or L.Draw.Event is not available');
      setError('Drawing tools are not available. Please refresh the page.');
      return;
    }

    // Remove old event listeners
    if (handlersRef.current) {
      map.off(DrawEvent.CREATED, handlersRef.current.created);
      map.off(DrawEvent.DRAWSTOP, handlersRef.current.stopped);
      handlersRef.current = null;
    }

    clearError();

    // Create draw handler based on mode
    let drawOptions: any = {
      shapeOptions: {
        color: '#3B82F6',
        fillColor: '#3B82F6',
        fillOpacity: 0.3,
        weight: 2,
      },
    };

    let handler: any = null;

    switch (mode) {
      case 'polygon':
        handler = new Draw.Polygon(map, drawOptions);
        break;
      case 'rectangle':
        handler = new Draw.Rectangle(map, drawOptions);
        break;
      case 'circle':
        handler = new Draw.Circle(map, {
          ...drawOptions,
          shapeOptions: {
            ...drawOptions.shapeOptions,
            radius: 500, // Default radius in meters
          },
        });
        break;
      case 'linestring':
        handler = new Draw.Polyline(map, {
          shapeOptions: {
            color: '#3B82F6',
            weight: 3,
          },
        });
        break;
    }

    if (!handler) {
      return;
    }

    drawHandlerRef.current = handler;

    // Capture current mode for use in event handlers
    const currentMode = mode;

    // Handle draw events
    const handleDrawCreated = (e: any) => {
      // Only process events for our active handler
      if (!drawHandlerRef.current || currentMode === null) {
        return;
      }
      const layer = e.layer;
      const geoJSON = layer.toGeoJSON();
      
      try {
        let featureType: FeatureType;
        let geometry: GeoJSON.Geometry;

        // Convert Leaflet draw shapes to GeoJSON
        if (currentMode === 'rectangle') {
          // Rectangle is stored as a polygon by Leaflet
          geometry = geoJSON.geometry as GeoJSON.Polygon;
          featureType = 'Rectangle';
        } else if (currentMode === 'circle') {
          // Circle needs to be converted to polygon using Turf.js for accuracy
          const circle = layer as L.Circle;
          const center = circle.getLatLng();
          const radiusMeters = circle.getRadius();
          
          // Use Turf.js to create a circle (which returns a polygon)
          const centerPoint = turf.point([center.lng, center.lat]);
          const circleFeature = turf.circle(centerPoint, radiusMeters / 1000, {
            steps: 64,
            units: 'kilometers',
          });
          
          geometry = circleFeature.geometry as GeoJSON.Polygon;
          featureType = 'Circle';
        } else if (currentMode === 'polygon') {
          geometry = geoJSON.geometry as GeoJSON.Polygon;
          featureType = 'Polygon';
        } else if (currentMode === 'linestring') {
          geometry = geoJSON.geometry as GeoJSON.LineString;
          featureType = 'LineString';
        } else {
          map.removeLayer(layer);
          return;
        }

        // Check if feature can be added (max count check)
        const maxCounts = {
          Polygon: DRAWING_CONFIG.maxPolygons,
          Rectangle: DRAWING_CONFIG.maxRectangles,
          Circle: DRAWING_CONFIG.maxCircles,
          LineString: DRAWING_CONFIG.maxLineStrings,
        };

        const validation = canAddFeature(featureType, features, maxCounts);
        if (!validation.canAdd) {
          if (layer && layer.remove) {
            layer.remove();
          }
          setError(validation.reason || 'Cannot add feature');
          setMode(null);
          return;
        }

        // Handle polygon overlap constraints (only for polygon types)
        if (['Polygon', 'Rectangle', 'Circle'].includes(featureType)) {
          try {
            const polygonGeometry = geometry as GeoJSON.Polygon;
            
            // Check for overlap
            if (hasPolygonOverlap(polygonGeometry, features)) {
              // Auto-trim the polygon
              const trimmedGeometry = trimPolygonOverlap(polygonGeometry, features);
              
              // Check if trimmed polygon is still valid
              if (trimmedGeometry.coordinates[0].length < 3) {
                if (layer && layer.remove) {
                  layer.remove();
                }
                setError('Polygon overlap could not be resolved. Please draw in a different area.');
                setMode(null);
                return;
              }
              
              geometry = trimmedGeometry;
            }
          } catch (error: any) {
            if (layer && layer.remove) {
              layer.remove();
            }
            setError(error.message || 'Error processing polygon overlap');
            setMode(null);
            return;
          }
        }

        // Create feature object
        const feature = {
          id: generateFeatureId(featureType),
          type: featureType,
          geometry,
          properties: {
            name: `${featureType} ${features.filter(f => f.type === featureType).length + 1}`,
            color: getColorForFeature(features.length),
            createdAt: new Date().toISOString(),
          },
        };

        // Remove the drawn layer from map (we'll render it through FeatureRenderer)
        if (layer && layer.remove) {
          layer.remove();
        }
        
        // Add feature to store
        addFeature(feature);
        clearError();
        
        // Disable drawing after feature is added
        if (drawHandlerRef.current) {
          try {
            drawHandlerRef.current.disable();
          } catch (e) {
            // Ignore errors
          }
        }
        setMode(null);
        
      } catch (error: any) {
        console.error('Error processing drawn feature:', error);
        if (layer && layer.remove) {
          layer.remove();
        }
        setError(error.message || 'Error processing drawn feature');
        setMode(null);
      }
    };

    // Handle draw cancel
    const handleDrawCanceled = () => {
      setMode(null);
      clearError();
    };

    // Store handlers for cleanup
    handlersRef.current = {
      created: handleDrawCreated,
      stopped: handleDrawCanceled,
    };

    // Attach event listeners
    map.on(DrawEvent.CREATED, handleDrawCreated);
    map.on(DrawEvent.DRAWSTOP, handleDrawCanceled);

    // Enable the drawing handler after a brief delay to ensure map is ready
    setTimeout(() => {
      try {
        if (drawHandlerRef.current && mode === currentMode) {
          drawHandlerRef.current.enable();
          console.log(`Drawing mode enabled: ${currentMode}`);
        }
      } catch (error) {
        console.error('Error enabling drawing handler:', error);
        setError('Failed to enable drawing tool. Please try again.');
        setMode(null);
      }
    }, 100);

    return () => {
      // Remove event listeners
      const DrawEvent = (L as any).Draw?.Event;
      if (handlersRef.current && DrawEvent) {
        map.off(DrawEvent.CREATED, handlersRef.current.created);
        map.off(DrawEvent.DRAWSTOP, handlersRef.current.stopped);
        handlersRef.current = null;
      }
      
      // Disable drawing handler
      if (drawHandlerRef.current) {
        try {
          drawHandlerRef.current.disable();
        } catch (e) {
          // Ignore cleanup errors
        }
        drawHandlerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, mode, features, setMode, addFeature, setError, clearError]);

  return null;
}

