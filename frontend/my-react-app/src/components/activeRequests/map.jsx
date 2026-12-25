// DSI Campus Interactive Map Component
import { MapContainer, TileLayer, Marker, Popup, Polyline, Polygon, Circle, CircleMarker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import recordedCoordinatesCsv from "../../constants/campusboundary.csv?raw";
import { useEffect,useRef,useState } from "react";
import { useSelector,useDispatch } from "react-redux";
import {setLocation} from "../../redux/location.js"
//custom hook
import { useOSRMRoute } from "../../hooks/useOSRMRoute";
import { useRequesterDestination } from "../../hooks/useRequesterDestination";
import { useReceiverLocation } from "../../hooks/useReceiverLocation.js";

import { CAMPUS_LANDMARKS } from "../../constants/campusLandmarks";
import { CAMPUS_POLYGON } from "../../constants/CAMPUS_BOUNDARY";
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


const DEFAULT_STEP = 0.00011; // ~11 meters per click

 function Simulation({ step = DEFAULT_STEP, onHeadingChange }) {
  const locationState=useSelector(state=>state.location.value)
  const dispatch=useDispatch();
  const joystickRef=useRef(null);
  const [joystickVector,setJoystickVector]=useState([0, 0]);

  const move = (dLat, dLng) => {
      const [lat, lng] = locationState.location;
    dispatch(setLocation( [
        Number((lat + dLat).toFixed(6)),
        Number((lng + dLng).toFixed(6)),
              ]));
  };

  useEffect(() => {
    const [x, y] = joystickVector;
    if (Math.abs(x) < 0.2 && Math.abs(y) < 0.2) return undefined;

    const intervalId = window.setInterval(() => {
      move(step * y * -1, step * x);
    }, 80);

    return () => window.clearInterval(intervalId);
  }, [joystickVector, locationState.location, step]);

  const updateJoystick = (event) => {
    const rect = joystickRef.current?.getBoundingClientRect();
    if (!rect) return;

    const radius = 38;
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > radius) {
      dx = (dx / distance) * radius;
      dy = (dy / distance) * radius;
    }

    const normalizedX = dx / radius;
    const normalizedY = dy / radius;
    setJoystickVector([normalizedX, normalizedY]);

    const magnitude = Math.sqrt(dx * dx + dy * dy);
    if (magnitude > radius * 0.2) {
      const heading = (Math.round(Math.atan2(dx, -dy) * (180 / Math.PI)) + 360) % 360;
      onHeadingChange?.(heading);
    }
  };

  const resetJoystick = (event) => {
    if (event?.currentTarget?.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setJoystickVector([0, 0]);
  };

  return (
    <div
      className="pointer-events-auto absolute top-16 left-5 z-[1000] flex flex-col items-start gap-2"
      // Prevent map dragging/zooming when clicking the buttons
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      {/* Joystick Controls (only visible when Simulation is ON) */}
      {locationState.isSimulated && (
        <div
          ref={joystickRef}
          role="application"
          aria-label="Direction joystick"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            updateJoystick(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              updateJoystick(event);
            }
          }}
          onPointerUp={resetJoystick}
          onPointerCancel={resetJoystick}
          className="relative h-28 w-28 touch-none cursor-pointer rounded-full border-4 border-white bg-gray-200/90 shadow-lg backdrop-blur-sm"
        >
          <span className="absolute left-1/2 top-2 -translate-x-1/2 text-xs text-gray-500">▲</span>
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-gray-500">▼</span>
          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">◄</span>
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">►</span>
          <div
            className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-500 bg-white shadow-md transition-[transform] duration-75"
            style={{
              transform: `translate(calc(-50% + ${joystickVector[0] * 38}px), calc(-50% + ${joystickVector[1] * 38}px))`,
            }}
          />
        </div>
      )}

      
    </div>
  );
}





const MapComponent = ({ task = null}) => {
const defaultInitialPos = [12.909407, 77.566853];
const [navigationHeading, setNavigationHeading] = useState(null);
  
  
  const { targetRequesterPos,setTargetRequesterPos }=useRequesterDestination({task});
  
  const {  displayLocation,accuracy,heading, }=useReceiverLocation(defaultInitialPos)
 
  const {
    setRemainingPath,
    remainingPath,
    loadingRoute,
    shortestDistance,
    estimatedDuration,
    fetchRoute,
    erasePath,
  } = useOSRMRoute();
  const gpsCompassHeading = Math.round((heading % 360 + 360) % 360);
  const currentCompassHeading = navigationHeading ?? gpsCompassHeading;
 const temp=[displayLocation[0],displayLocation[1]]

  useEffect(() => {
    if (task?.status === "ACCEPTED") {
      const gatePos=CAMPUS_LANDMARKS[0].coords
      fetchRoute(displayLocation, gatePos);
    }
  }, [task?.status, displayLocation, targetRequesterPos, fetchRoute]);
  useEffect(() => {
    if (task?.status === "PICKED") {
      fetchRoute(displayLocation, targetRequesterPos);
    }
  }, [task?.status, displayLocation, targetRequesterPos, fetchRoute]);
  useEffect(() => {
    if (task?.status !== "PICKED" && task?.status !== "ACCEPTED") {
       setRemainingPath(0);
    }
  }, [task?.status, displayLocation, targetRequesterPos, fetchRoute]);

  useEffect(() => {
    erasePath(displayLocation);
  }, [displayLocation, erasePath]);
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

        <RecenterMap location={displayLocation} />
        <MapClickHandler onSelectDestination={(pos) => setDestination(pos)} />

        {/* Campus boundary service area */}
        <Polygon
          positions={CAMPUS_POLYGON.map(({ lat, lng }) => [lat, lng])}
          pathOptions={{
            color: "#EAB308",
            fillColor: "#EAB308",
            fillOpacity: 0.05,
            weight: 1,
          }}
        />

        {/* Main Gate 100-meter campus acceptance area */}
        <Circle
          center={CAMPUS_LANDMARKS.find((landmark) => landmark.id === "main_gate")?.coords}
          radius={100}
          pathOptions={{
            color: "#22C55E",
            fillColor: "#22C55E",
            fillOpacity: 0.15,
            weight: 1,
          }}
        />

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
 
      </MapContainer>

      
            
    </div>
  );
};

export default MapComponent;

