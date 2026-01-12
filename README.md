# OpenStreetMap Drawing Application

A professional web application for drawing and managing geometric features on OpenStreetMap with advanced spatial constraints and GeoJSON export capabilities.

![React](https://img.shields.io/badge/React-19.2.0-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-green)
![Turf.js](https://img.shields.io/badge/Turf.js-7.3.1-orange)

## Features

- 🗺️ **OpenStreetMap Integration**: Render free OSM tiles with smooth zooming and panning
- ✏️ **Multiple Drawing Tools**: Draw Polygon, Rectangle, Circle, and Line String features
- 🚫 **Smart Overlap Handling**: Auto-trim polygons to prevent overlaps (Circle, Rectangle, Polygon only)
- 📏 **Flexible Line Strings**: Line Strings can freely overlap other features
- ⚙️ **Dynamic Configuration**: Easily adjustable maximum shapes per type
- 💾 **GeoJSON Export**: Export all features with geometry and properties
- 🎨 **Modern UI**: Clean, intuitive interface with professional design
- 🔒 **Type Safety**: Full TypeScript support with strict typing

## Technology Stack

- **React 19** with **TypeScript** - Modern UI framework with type safety
- **Leaflet** & **react-leaflet** - Map rendering and interaction
- **leaflet-draw** - Drawing tools for geometric features
- **Turf.js** - Advanced spatial operations for polygon handling
- **Zustand** - Lightweight state management
- **Vite** - Fast development and build tooling

## Setup & Run Instructions

### Prerequisites

- **Node.js** >= 20.10.0
- **npm** >= 10.2.3

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd assingment
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   - The application will be available at `http://localhost:5173` (or the port shown in terminal)

### Build for Production

```bash
npm run build
```

The production build will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── Map/
│   │   ├── MapComponent.tsx      # Main map container
│   │   ├── FeatureRenderer.tsx   # Renders drawn features
│   │   └── DrawingHandler.tsx    # Handles drawing interactions
│   └── Toolbar/
│       ├── DrawingToolbar.tsx    # Drawing tools sidebar
│       └── DrawingToolbar.css    # Toolbar styles
├── config/
│   └── drawingConfig.ts          # Dynamic configuration for max shapes
├── store/
│   └── useDrawingStore.ts        # Zustand state management
├── types/
│   └── index.ts                  # TypeScript type definitions
├── utils/
│   ├── colors.ts                 # Color palette utilities
│   ├── geojsonExport.ts          # GeoJSON export functionality
│   └── spatialOperations.ts      # Polygon overlap logic
├── App.tsx                       # Main application component
└── main.tsx                      # Application entry point
```

## Polygon Overlap Logic Explanation

### Overview

The application implements a sophisticated non-overlapping polygon system that ensures **Circle, Rectangle, and Polygon** features do not overlap. **Line Strings** are excluded from this constraint and can freely overlap other features.

### Implementation Details

The overlap handling logic is implemented in `src/utils/spatialOperations.ts` using **Turf.js** for spatial operations.

#### 1. **Overlap Detection** (`hasPolygonOverlap`)

- Uses `turf.intersect()` to check if the new polygon intersects with any existing polygon-type features
- Calculates intersection area to determine if overlap is significant (not just touching)
- **Prevents full enclosure**: 
  - Throws an error if new polygon fully encloses an existing polygon
  - Throws an error if new polygon is fully enclosed by an existing polygon

```typescript
// Check for intersection
const intersection = turf.intersect(newFeature, existingPolygon);
if (intersection && intersectionArea > threshold) {
  // Handle overlap or throw error for full enclosure
}
```

#### 2. **Auto-Trim Operation** (`trimPolygonOverlap`)

When an overlap is detected (but not a full enclosure), the system automatically trims the new polygon:

- Uses `turf.difference()` to subtract overlapping areas from the new polygon
- Handles cases where difference results in `MultiPolygon` by selecting the largest polygon
- Ensures the trimmed polygon maintains at least 3 coordinates to be valid

```typescript
// Subtract existing polygon from new one
const difference = turf.difference(trimmedPolygon, existingPolygon);

// If result is MultiPolygon, select largest
if (difference.geometry.type === 'MultiPolygon') {
  // Find and use largest polygon
}
```

#### 3. **Error Handling**

The system provides clear error messages:
- **Full enclosure**: "Cannot create a polygon that fully encloses another polygon"
- **Fully enclosed**: "Cannot create a polygon that is fully enclosed by another polygon"
- **Invalid trim result**: "Polygon overlap could not be resolved. Please draw in a different area."

### Why This Approach?

1. **User Experience**: Auto-trimming allows users to draw freely without manual editing
2. **Data Integrity**: Prevents invalid overlapping geometries in exported GeoJSON
3. **Flexibility**: Line Strings remain flexible as they don't represent enclosed areas
4. **Accuracy**: Turf.js provides industry-standard spatial operations

### Visual Flow

```
User draws polygon
       ↓
Check maximum count limit
       ↓
Check for overlap with existing polygons
       ↓
   ┌───┴───┐
   │       │
Overlap?  No Overlap?
   │       │
   │       └─→ Add feature ✓
   │
   ↓
Full Enclosure?
   │
   ├─ Yes → Show error ❌
   │
   └─ No → Auto-trim polygon
           │
           └─→ Add trimmed feature ✓
```

## Dynamic Configuration

Maximum shapes per type can be easily configured in `src/config/drawingConfig.ts`:

```typescript
export const DRAWING_CONFIG: DrawingConfig = {
  maxPolygons: 10,      // Maximum polygons
  maxRectangles: 5,     // Maximum rectangles
  maxCircles: 5,        // Maximum circles
  maxLineStrings: 20,   // Maximum line strings
};
```

Simply modify these values to adjust limits. The UI will automatically reflect the changes and disable tools when limits are reached.

## Sample GeoJSON Export

When you export features, the application generates a standard GeoJSON FeatureCollection. Here's a sample:

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "polygon-1234567890-abc123",
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [-0.09, 51.505],
            [-0.08, 51.505],
            [-0.08, 51.506],
            [-0.09, 51.506],
            [-0.09, 51.505]
          ]
        ]
      },
      "properties": {
        "name": "Polygon 1",
        "color": "#3B82F6",
        "createdAt": "2024-01-15T10:30:00.000Z",
        "shapeType": "Polygon"
      }
    },
    {
      "type": "Feature",
      "id": "circle-1234567891-def456",
      "geometry": {
        "type": "Polygon",
        "coordinates": [
          [
            [-0.07, 51.505],
            [-0.069, 51.505],
            [-0.068, 51.506],
            [-0.069, 51.507],
            [-0.07, 51.507],
            [-0.071, 51.506],
            [-0.071, 51.505],
            [-0.07, 51.505]
          ]
        ]
      },
      "properties": {
        "name": "Circle 1",
        "color": "#EF4444",
        "createdAt": "2024-01-15T10:31:00.000Z",
        "shapeType": "Circle"
      }
    },
    {
      "type": "Feature",
      "id": "linestring-1234567892-ghi789",
      "geometry": {
        "type": "LineString",
        "coordinates": [
          [-0.10, 51.504],
          [-0.09, 51.505],
          [-0.08, 51.506]
        ]
      },
      "properties": {
        "name": "Line String 1",
        "color": "#10B981",
        "createdAt": "2024-01-15T10:32:00.000Z",
        "shapeType": "LineString"
      }
    }
  ]
}
```

### GeoJSON Structure

- **FeatureCollection**: Root container for all features
- **Feature**: Individual geometric feature with:
  - `id`: Unique identifier
  - `geometry`: GeoJSON geometry (Polygon, LineString)
  - `properties`: Metadata including:
    - `name`: Human-readable name
    - `color`: Display color (hex)
    - `createdAt`: ISO timestamp
    - `shapeType`: Original shape type (Polygon, Rectangle, Circle, LineString)

**Note**: Circles and Rectangles are stored as Polygons in GeoJSON format, but their original type is preserved in the `shapeType` property.

## Usage Guide

### Drawing Features

1. **Select a drawing tool** from the toolbar on the left
2. **Click on the map** to start drawing:
   - **Polygon**: Click multiple points, double-click to finish
   - **Rectangle**: Click and drag to create rectangle
   - **Circle**: Click center, drag to set radius
   - **Line String**: Click multiple points, double-click to finish
3. **Feature is automatically added** (or auto-trimmed if overlapping)
4. **Click tool again** to cancel drawing mode

### Managing Features

- **View feature info**: Click on any drawn feature to see popup with details
- **Export**: Click "Export GeoJSON" to download all features
- **Clear All**: Remove all features (confirmation required)

### Error Messages

The application shows clear error messages for:
- Maximum shape limit reached
- Polygon fully encloses another
- Polygon is fully enclosed by another
- Overlap cannot be resolved

## Code Quality

- ✅ **Modular Architecture**: Separated concerns (components, hooks, utils, services)
- ✅ **TypeScript Strict Mode**: Full type safety throughout
- ✅ **Inline Comments**: Complex logic documented (especially spatial operations)
- ✅ **Error Handling**: Comprehensive error messages and graceful degradation
- ✅ **Performance**: Efficient rendering with React hooks and Leaflet optimizations

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

This project is created as an assignment submission.

## Author

Created with ❤️ for a frontend development assignment

---

**Ready to deploy?** This application can be easily hosted on:
- **Vercel**: `vercel deploy`
- **Netlify**: Connect GitHub repository
- **GitHub Pages**: Use `npm run build` and deploy `dist` folder
