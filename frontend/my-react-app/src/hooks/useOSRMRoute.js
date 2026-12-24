import { useState, useCallback } from "react";
import { getDistance, getHaversineDistanceMeters } from "../utils/mapUtils";
import { useGeo } from "../api/useGeo";

export const useOSRMRoute = () => {
  const [fullRoadPath, setFullRoadPath] = useState([]);
  const [remainingPath, setRemainingPath] = useState([]);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [shortestDistance, setShortestDistance] = useState(null);
  const [estimatedDuration, setEstimatedDuration] = useState(null);
  const { fetchOSRMRoute } = useGeo();

  const validPosition = (position) =>
    Array.isArray(position) &&
    position.length >= 2 &&
    Number.isFinite(position[0]) &&
    Number.isFinite(position[1]);

  const fetchRoute = useCallback(async (startPos, endPos) => {
    if (!validPosition(startPos) || !validPosition(endPos)) return;

    setLoadingRoute(true);
    const startLngLat = `${startPos[1]},${startPos[0]}`;
    const endLngLat = `${endPos[1]},${endPos[0]}`;

    try {
      const data = await fetchOSRMRoute(startLngLat, endLngLat);
      const route = data?.routes?.[0];

      if (route) {
        if (route.geometry?.coordinates?.length) {
          setFullRoadPath(route.geometry.coordinates.map(([lng, lat]) => [lat, lng]));
        } else {
          setFullRoadPath([startPos, endPos]);
        }

        if (typeof route.distance === "number") {
          const distMeters = route.distance;
          setShortestDistance(distMeters < 1000
            ? `${Math.round(distMeters)} m`
            : `${(distMeters / 1000).toFixed(2)} km`);
        }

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
  }, [fetchOSRMRoute]);
  
 
  // Real-time Path Erasing based on Smoothed Receiver Position
  const erasePath = useCallback((currentPos) => {
    if (!validPosition(currentPos) || fullRoadPath.length === 0) return;

    let closestIndex = 0;
    let minDistance = Infinity;
    for (let i = 0; i < fullRoadPath.length; i++) {
      if (!validPosition(fullRoadPath[i])) continue;
      const dist = getDistance(currentPos, fullRoadPath[i]);
      if (dist < minDistance) {
        minDistance = dist;
        closestIndex = i;
      }
    }

    const upcomingPoints = fullRoadPath.slice(closestIndex + 1);
    setRemainingPath([currentPos, ...upcomingPoints]);
  }, [fullRoadPath]);

  return {
     setRemainingPath,
     fullRoadPath,
     remainingPath,
     loadingRoute,
     shortestDistance,
     estimatedDuration,
     fetchRoute,
     erasePath
  };
};
