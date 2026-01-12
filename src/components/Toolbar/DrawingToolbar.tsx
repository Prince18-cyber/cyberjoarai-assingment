import type { DrawingMode } from '../../types';
import { useDrawingStore } from '../../store/useDrawingStore';
import { DRAWING_CONFIG } from '../../config/drawingConfig';
import { exportToGeoJSON, downloadGeoJSON } from '../../utils/geojsonExport';
import './DrawingToolbar.css';

export function DrawingToolbar() {
  const { mode, features, setMode, clearFeatures, error } = useDrawingStore();

  const handleToolClick = (toolMode: DrawingMode) => {
    if (mode === toolMode) {
      setMode(null); // Toggle off if already selected
    } else {
      setMode(toolMode);
    }
  };

  const handleExport = () => {
    if (features.length === 0) {
      alert('No features to export. Please draw some features first.');
      return;
    }

    const geojson = exportToGeoJSON(features);
    downloadGeoJSON(geojson);
  };

  const handleClear = () => {
    if (features.length === 0) {
      return;
    }
    
    if (confirm(`Are you sure you want to clear all ${features.length} feature(s)?`)) {
      clearFeatures();
      setMode(null);
    }
  };

  // Count features by type
  const featureCounts = {
    Polygon: features.filter((f) => f.type === 'Polygon').length,
    Rectangle: features.filter((f) => f.type === 'Rectangle').length,
    Circle: features.filter((f) => f.type === 'Circle').length,
    LineString: features.filter((f) => f.type === 'LineString').length,
  };

  const isToolDisabled = (toolType: DrawingMode) => {
    if (!toolType) return false;
    
    const counts = {
      polygon: featureCounts.Polygon,
      rectangle: featureCounts.Rectangle,
      circle: featureCounts.Circle,
      linestring: featureCounts.LineString,
    };

    const limits = {
      polygon: DRAWING_CONFIG.maxPolygons,
      rectangle: DRAWING_CONFIG.maxRectangles,
      circle: DRAWING_CONFIG.maxCircles,
      linestring: DRAWING_CONFIG.maxLineStrings,
    };

    return counts[toolType] >= limits[toolType];
  };

  return (
    <div className="drawing-toolbar">
      <div className="toolbar-header">
        <h2>Drawing Tools</h2>
        <div className="feature-count">
          {features.length} feature{features.length !== 1 ? 's' : ''}
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      <div className="toolbar-section">
        <h3>Polygon Tools</h3>
        <div className="tool-grid">
          <button
            className={`tool-button ${mode === 'polygon' ? 'active' : ''} ${isToolDisabled('polygon') ? 'disabled' : ''}`}
            onClick={() => handleToolClick('polygon')}
            disabled={isToolDisabled('polygon')}
            title={`Draw Polygon (${featureCounts.Polygon}/${DRAWING_CONFIG.maxPolygons})`}
          >
            <span className="tool-icon">🔺</span>
            <span className="tool-label">Polygon</span>
            <span className="tool-count">{featureCounts.Polygon}/{DRAWING_CONFIG.maxPolygons}</span>
          </button>

          <button
            className={`tool-button ${mode === 'rectangle' ? 'active' : ''} ${isToolDisabled('rectangle') ? 'disabled' : ''}`}
            onClick={() => handleToolClick('rectangle')}
            disabled={isToolDisabled('rectangle')}
            title={`Draw Rectangle (${featureCounts.Rectangle}/${DRAWING_CONFIG.maxRectangles})`}
          >
            <span className="tool-icon">▭</span>
            <span className="tool-label">Rectangle</span>
            <span className="tool-count">{featureCounts.Rectangle}/{DRAWING_CONFIG.maxRectangles}</span>
          </button>

          <button
            className={`tool-button ${mode === 'circle' ? 'active' : ''} ${isToolDisabled('circle') ? 'disabled' : ''}`}
            onClick={() => handleToolClick('circle')}
            disabled={isToolDisabled('circle')}
            title={`Draw Circle (${featureCounts.Circle}/${DRAWING_CONFIG.maxCircles})`}
          >
            <span className="tool-icon">⭕</span>
            <span className="tool-label">Circle</span>
            <span className="tool-count">{featureCounts.Circle}/{DRAWING_CONFIG.maxCircles}</span>
          </button>
        </div>
      </div>

      <div className="toolbar-section">
        <h3>Line Tool</h3>
        <div className="tool-grid">
          <button
            className={`tool-button ${mode === 'linestring' ? 'active' : ''} ${isToolDisabled('linestring') ? 'disabled' : ''}`}
            onClick={() => handleToolClick('linestring')}
            disabled={isToolDisabled('linestring')}
            title={`Draw Line (${featureCounts.LineString}/${DRAWING_CONFIG.maxLineStrings})`}
          >
            <span className="tool-icon">📏</span>
            <span className="tool-label">Line String</span>
            <span className="tool-count">{featureCounts.LineString}/{DRAWING_CONFIG.maxLineStrings}</span>
          </button>
        </div>
      </div>

      <div className="toolbar-section">
        <h3>Actions</h3>
        <div className="action-buttons">
          <button
            className="action-button export-button"
            onClick={handleExport}
            disabled={features.length === 0}
            title="Export all features as GeoJSON"
          >
            <span className="action-icon">💾</span>
            Export GeoJSON
          </button>

          <button
            className="action-button clear-button"
            onClick={handleClear}
            disabled={features.length === 0}
            title="Clear all features"
          >
            <span className="action-icon">🗑️</span>
            Clear All
          </button>
        </div>
      </div>

      <div className="toolbar-footer">
        <div className="info-text">
          <strong>Tips:</strong>
          <ul>
            <li>Polygons (Circle, Rectangle, Polygon) must not overlap</li>
            <li>Line Strings can freely overlap</li>
            <li>Click a tool to start drawing, click again to cancel</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

