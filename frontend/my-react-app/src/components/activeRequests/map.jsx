// DSI Campus Interactive Map Component
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, CircleMarker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import recordedCoordinatesCsv from "../../constants/coordinates (2).csv?raw";
import { useEffect,useState } from "react";
import { useSelector,useDispatch } from "react-redux";
import {setLocation} from "../../redux/location.js"
//custom hook
import { useOSRMRoute } from "../../hooks/useOSRMRoute";
import { useRequesterDestination } from "../../hooks/useRequesterDestination";
import { useReceiverLocation } from "../../hooks/useReceiverLocation.js";

import { CAMPUS_LANDMARKS } from "../../constants/campusLandmarks";
import { createArrowIcon,createLandmarkIcon,createRequesterIcon,MapClickHandler,RecenterMap} from "../../utils/mapUtils";
 




const RECORDED_COORDINATES = recordedCoordinatesCsv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((row) => {
    const [latitude, longitude] = row.split(",");
    return [Number(latitude), Number(longitude)];
  })
  .filter(([latitude, longitude]) =>
    Number.isFinite(latitude) && Number.isFinite(longitude)
  );


const DEFAULT_STEP = 0.00005; // ~11 meters per click

 function Simulation({ step = DEFAULT_STEP, onHeadingChange }) {
  const locationState=useSelector(state=>state.location.value)
  const dispatch=useDispatch();
  const move = (dLat, dLng) => {
      const [lat, lng] = locationState.location;
    dispatch(setLocation( [
        Number((lat + dLat).toFixed(6)),
        Number((lng + dLng).toFixed(6)),
              ]));
  };

  const moveDirection = (dLat, dLng, heading) => {
    move(dLat, dLng);
    onHeadingChange?.(heading);
  };

  const arrowBtnClass =
    "flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 bg-gray-50 text-base font-bold text-gray-800 transition hover:bg-gray-200 active:scale-95 cursor-pointer";

  return (
    <div
      className="pointer-events-auto absolute top-5 left-5 z-[1000] flex flex-col items-start gap-2"
      // Prevent map dragging/zooming when clicking the buttons
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      {/* D-Pad Arrow Controls (only visible when Simulation is ON) */}
      {locationState.isSimulated && (
        <div className="grid grid-cols-3 grid-rows-3 gap-1 rounded-xl bg-white/90 p-2 shadow-lg backdrop-blur-sm">
          <div />
          <button
            type="button"
            onClick={() => moveDirection(step, 0, 0)}
            aria-label="Move Up"
            className={arrowBtnClass}
          >
            ▲
          </button>
          <div />

          <button
            type="button"
            onClick={() => moveDirection(0, -step, 270)}
            aria-label="Move Left"
            className={arrowBtnClass}
          >
            ◄
          </button>
          <button
            type="button"
            disabled
            className="flex h-10 w-10 cursor-default items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-base font-bold text-gray-400 opacity-50"
          >
            •
          </button>
          <button
            type="button"
            onClick={() => moveDirection(0, step, 90)}
            aria-label="Move Right"
            className={arrowBtnClass}
          >
            ►
          </button>

          <div />
          <button
            type="button"
            onClick={() => moveDirection(-step, 0, 180)}
            aria-label="Move Down"
            className={arrowBtnClass}
          >
            ▼
          </button>
          <div />
        </div>
      )}

      
    </div>
  );
}
const MapComponent = ({ task = null}) => {
const defaultInitialPos = [12.909407, 77.566853];
 const [navigationHeading, setNavigationHeading] = useState(null);
  
  
  const { targetRequesterPos,setTargetRequesterPos }=useRequesterDestination({task });
  
  const {userLocation,
    displayLocation,
    accuracy,
    heading,
  }=useReceiverLocation(defaultInitialPos)
   
  const {
  remainingPath,
  loadingRoute,
  shortestDistance,
  estimatedDuration,
} = useOSRMRoute({
  displayLocation,
  targetRequesterPos,
});


 

  const gpsCompassHeading = Math.round((heading % 360 + 360) % 360);
  const currentCompassHeading = navigationHeading ?? gpsCompassHeading;
   
 const temp=[displayLocation[0],displayLocation[1]]

  return (
    <div className="w-full h-full relative font-sans select-none overflow-hidden">
      <Simulation onHeadingChange={setNavigationHeading}/>
      <MapContainer
        center={displayLocation}
        zoom={18}
        maxZoom={22}
        dragging={true}
        touchZoom={true}
        doubleClickZoom={true}
        scrollWheelZoom={true}
        zoomControl={false}
        className="h-full w-full cursor-crosshair z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={22}
          maxNativeZoom={19}
        />

        {/* <RecenterMap location={displayLocation} /> */}
        <MapClickHandler onSelectDestination={(pos) => setDestination(pos)} />
        {/* Receiver Accuracy Circle */}
        {accuracy > 0 && (
          <Circle
            center={displayLocation}
            radius={accuracy}
            pathOptions={{
              color: "#3B82F6",
              fillColor: "#60A5FA",
              fillOpacity: 0.15,
              weight: 1,
            }}
          />
        )}

        {/* Receiver Rotatable Arrow Marker */}
        
        <Marker
          position={temp}
          icon={createArrowIcon(currentCompassHeading)}
          zIndexOffset={1000}
        >
          <Popup>
            <div className="text-xs font-sans">
              <strong className="text-sm font-semibold text-blue-600">Receiver Live GPS Location</strong>
            </div>
          </Popup>
        </Marker>
        
        {targetRequesterPos && (
          <Marker position={targetRequesterPos} icon={createRequesterIcon()}>
            <Popup>
              <div className="p-1 font-sans text-xs min-w-[160px]">
                <span className="inline-block rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 mb-1">
                  Requester Destination
                </span>
                <strong className="block text-sm font-bold text-gray-900 mb-0.5">
                  {task?.requester_id?.name || "Requester"}
                </strong>
                {task?.details && (
                  <p className="text-gray-600 text-[11px] mb-1">
                    Block {task.details.block}, Floor {task.details.floor}, Room {task.details.room}
                  </p>
                )}
                {shortestDistance && (
                  <p className="text-blue-600 font-bold text-xs mt-1">
                    Shortest Dist: {shortestDistance}
                  </p>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {CAMPUS_LANDMARKS.map((landmark) => (
          <Marker
            key={landmark.id}
            position={landmark.coords}
            icon={createLandmarkIcon(landmark.svg, landmark.bgColor)}
            eventHandlers={{
              click: () => {
                setDestination(landmark.coords);
                setSelectedLandmark(landmark);
              },
            }}
          >
            <Popup>
              <div className="p-1 font-sans text-xs min-w-[160px]">
                <span className="inline-block rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600 mb-1">
                  {landmark.category}
                </span>
                <strong className="block text-sm font-bold text-gray-900 mb-1">
                  {landmark.name}
                </strong>
                <button
                  onClick={() => setTargetRequesterPos(landmark.coords)}
                  className="w-full mt-2 rounded bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white shadow hover:bg-blue-700 cursor-pointer"
                >
                  🚀 Navigate Here
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Selected Custom Destination Marker if clicked on map outside landmarks */}
        {targetRequesterPos && !CAMPUS_LANDMARKS.some((l) => l.coords[0] === targetRequesterPos[0] && l.coords[1] === targetRequesterPos[1]) && (
          <Marker position={targetRequesterPos}>
            <Popup>
              <div className="text-xs font-sans">
                <strong className="text-sm font-semibold text-red-600">Custom Destination</strong>
              </div>
            </Popup>
          </Marker>
        )}

        {/* OSRM Shortest Path Blue Polyline Line */}
        {remainingPath.length > 1 && (
          <Polyline
            positions={remainingPath}
            pathOptions={{
              color: "#2563EB",
              weight: 6,
              opacity: 0.85,
              lineJoin: "round",
            }}
          />
        )}

        {/* Recorded dotted-line coordinates */}
        {RECORDED_COORDINATES.filter((_, index) => index % 8 === 0).map(([latitude, longitude], index) => (
          <CircleMarker
            key={`recorded-${latitude}-${longitude}-${index}`}
            center={[latitude, longitude]}
            radius={2}
            pathOptions={{
              color: "#EF4444",
              fillColor: "#EF4444",
              fillOpacity: 1,
              weight: 1,
            }}
          />
        ))}
      </MapContainer>

      
            
    </div>
  );
};

export default MapComponent;

