export type DrawingMode = 'polygon' | 'rectangle' | 'circle' | 'linestring' | null;

export type FeatureType = 'Polygon' | 'Rectangle' | 'Circle' | 'LineString';

export interface DrawingConfig {
  maxPolygons: number;
  maxRectangles: number;
  maxCircles: number;
  maxLineStrings: number;
}

export interface MapFeature {
  id: string;
  type: FeatureType;
  geometry: GeoJSON.Geometry;
  properties: {
    name: string;
    color: string;
    createdAt: string;
  };
}

export interface DrawingState {
  mode: DrawingMode;
  features: MapFeature[];
  error: string | null;
}

