import { MapComponent } from './components/Map/MapComponent';
import { DrawingToolbar } from './components/Toolbar/DrawingToolbar';
import './App.css';

function App() {
  return (
    <div className="app-container">
      <DrawingToolbar />
      <div className="map-wrapper">
        <MapComponent />
      </div>
    </div>
  );
}

export default App;
