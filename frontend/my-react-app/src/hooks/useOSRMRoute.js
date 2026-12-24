import { useState, useEffect } from "react";
import { getDistance, getHaversineDistanceMeters } from "../utils/mapUtils";

export const useOSRMRoute = ({
  displayLocation,
    targetRequesterPos,
}) => {
  const [fullRoadPath, setFullRoadPath] = useState([]);
  const [remainingPath, setRemainingPath] = useState([]);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [shortestDistance, setShortestDistance] = useState(null);
  const [estimatedDuration, setEstimatedDuration] = useState(null);

  // Fetch OSRM Road Route & calculate shortest distance from receiver to target location
    const startPos = displayLocation;
    const endPos =targetRequesterPos;
  useEffect(() => {
    

    const fetchRoadRoute = async () => {
      try {
        setLoadingRoute(true);
        const validPosition = (position) =>
        Array.isArray(position) &&
        position.length >= 2 &&
        Number.isFinite(position[0]) &&
        Number.isFinite(position[1]);

      if (!validPosition(startPos) || !validPosition(endPos)) return;
        const startLngLat = `${startPos[1]},${startPos[0]}`;
        const endLngLat = `${endPos[1]},${endPos[0]}`;

        let data = null;
        try {
          // Try OSRM foot/walking profile first (credentials omitted to pass CORS *)
          const resFoot = await fetch(
            `https://router.project-osrm.org/route/v1/foot/${startLngLat};${endLngLat}?overview=full&geometries=geojson&steps=true`,
            { credentials: "omit" }
          );
          if (resFoot.ok) {
            data = await resFoot.json();
          }
        } catch (footErr) {
          console.warn("OSRM foot profile failed, falling back to driving profile:", footErr);
        }

        if (!data || !data.routes || data.routes.length === 0) {
          // Fallback to driving profile
          const resDriving = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${startLngLat};${endLngLat}?overview=full&geometries=geojson&steps=true`,
            { credentials: "omit" }
          );
          if (resDriving.ok) {
            data = await resDriving.json();
          }
        }

        if (data?.routes?.[0]) {
          const route = data.routes[0];

          // Parse OSRM Path Coordinates Array [lat, lng]
          if (route.geometry?.coordinates && route.geometry.coordinates.length > 0) {
            const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            setFullRoadPath(coords);
          } else {
            setFullRoadPath([startPos, endPos]);
          }

          // Calculate Shortest Distance (Meters to Km)
          if (typeof route.distance === "number") {
            const distMeters = route.distance;
            if (distMeters < 1000) {
              setShortestDistance(`${Math.round(distMeters)} m`);
            } else {
              setShortestDistance(`${(distMeters / 1000).toFixed(2)} km`);
            }
          }

          // Calculate Estimated Travel Time (Seconds to Mins)
          if (typeof route.duration === "number") {
            const durMins = Math.max(1, Math.ceil(route.duration / 60));
            setEstimatedDuration(`${durMins} min${durMins > 1 ? "s" : ""}`);
          }
        } else {
          setFullRoadPath([startPos, endPos]);
          const fallbackDist = getHaversineDistanceMeters(startPos, endPos);
          setShortestDistance(fallbackDist < 1000 ? `${Math.round(fallbackDist)} m` : `${(fallbackDist / 1000).toFixed(2)} km`);
          setEstimatedDuration(`${Math.max(1, Math.ceil((fallbackDist / 1.4) / 60))} mins`);
        }
      } catch (error) {
        console.error("OSRM Route fetch error, using direct campus path & Haversine distance:", error);
        setFullRoadPath([startPos, endPos]);
        const fallbackDist = getHaversineDistanceMeters(startPos, endPos);
        setShortestDistance(fallbackDist < 1000 ? `${Math.round(fallbackDist)} m` : `${(fallbackDist / 1000).toFixed(2)} km`);
        setEstimatedDuration(`${Math.max(1, Math.ceil((fallbackDist / 1.4) / 60))} mins`);
      } finally {
        setLoadingRoute(false);
      }
    };

    fetchRoadRoute();
  }, [
    targetRequesterPos?.[0],
    targetRequesterPos?.[1],
    displayLocation?.[0],
    displayLocation?.[1],
  ]);

  // Real-time Path Erasing based on Smoothed Receiver Position
  useEffect(() => {
    const currentPos = displayLocation;
    if (!currentPos || fullRoadPath.length === 0) return;

    let closestIndex = 0;
    let minDistance = Infinity;
    const validPosition = (position) =>
  Array.isArray(position) &&
  position.length >= 2 &&
  Number.isFinite(position[0]) &&
  Number.isFinite(position[1]);

if (!validPosition(startPos) || !validPosition(endPos)) return;
    for (let i = 0; i < fullRoadPath.length; i++) {
  const validPosition = (position) =>
  Array.isArray(position) &&
  position.length >= 2 &&
  Number.isFinite(position[0]) &&
  Number.isFinite(position[1]);

if (!validPosition(startPos) || !validPosition(endPos)) return;
      const dist = getDistance(currentPos, fullRoadPath[i]);
      if (dist < minDistance) {
        minDistance = dist;
        closestIndex = i;
      }
    }

    const upcomingPoints = fullRoadPath.slice(closestIndex + 1);
    setRemainingPath([currentPos, ...upcomingPoints]);
  }, [displayLocation, fullRoadPath]);

  return {
    fullRoadPath,
    remainingPath,
    loadingRoute,
    shortestDistance,
    estimatedDuration,
  };
};
