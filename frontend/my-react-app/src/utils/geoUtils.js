import { CAMPUS_LANDMARKS } from "../constants/campusLandmarks";
import { CAMPUS_BOUNDS, CAMPUS_POLYGON } from "../constants/CAMPUS_BOUNDARY";

const normalizeCoordinates = (position) => {
  if (Array.isArray(position)) {
    return [position[0], position[1]];
  }

  if (position?.latitude !== undefined && position?.longitude !== undefined) {
    return [position.latitude, position.longitude];
  }

  return null;
};

export const getDistanceInMeters = (positionA, positionB) => {
  const normalizedA = normalizeCoordinates(positionA);
  const normalizedB = normalizeCoordinates(positionB);

  if (!normalizedA || !normalizedB) return Infinity;

  const [latA, lngA] = normalizedA;
  const [latB, lngB] = normalizedB;

  if (
    !Number.isFinite(latA) ||
    !Number.isFinite(lngA) ||
    !Number.isFinite(latB) ||
    !Number.isFinite(lngB)
  ) {
    return Infinity;
  }

  const earthRadiusMeters = 6371000;
  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const latDistance = toRadians(latB - latA);
  const lngDistance = toRadians(lngB - lngA);

  const haversine =
    Math.sin(latDistance / 2) * Math.sin(latDistance / 2) +
    Math.cos(toRadians(latA)) *
      Math.cos(toRadians(latB)) *
      Math.sin(lngDistance / 2) *
      Math.sin(lngDistance / 2);

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

export const canConfirm = (
  receiverPosition,
  destinationPosition,
  maxDistanceMeters = 20
) => {
  if (!Array.isArray(destinationPosition) || destinationPosition.length < 2) {
    return false;
  }

  const normalizedDestination = normalizeCoordinates(destinationPosition);
  if (!normalizedDestination) return false;

  const distanceMeters = getDistanceInMeters(receiverPosition, normalizedDestination);
  return Number.isFinite(distanceMeters) && distanceMeters <= maxDistanceMeters;
};

export const isReceiverInsideCampus = (currentPosition, radiusMeters = 20) => {
  const mainGate = CAMPUS_LANDMARKS.find((landmark) => landmark.id === "main_gate");
  if (!mainGate) return false;

  return getDistanceInMeters(currentPosition, mainGate.coords) <= radiusMeters;
};

export const isPositionInsideCampus = (position) => {
  const normalizedPosition = normalizeCoordinates(position);
  if (!normalizedPosition) return false;

  const [latitude, longitude] = normalizedPosition;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;

  if (
    latitude < CAMPUS_BOUNDS.minLat ||
    latitude > CAMPUS_BOUNDS.maxLat ||
    longitude < CAMPUS_BOUNDS.minLng ||
    longitude > CAMPUS_BOUNDS.maxLng
  ) {
    return false;
  }

  let isInside = false;

  for (let i = 0, j = CAMPUS_POLYGON.length - 1; i < CAMPUS_POLYGON.length; j = i++) {
    const pointI = CAMPUS_POLYGON[i];
    const pointJ = CAMPUS_POLYGON[j];

    const crossesLatitude =
      (pointI.lat > latitude) !== (pointJ.lat > latitude);

    if (crossesLatitude) {
      const intersectionLongitude =
        pointJ.lng +
        ((latitude - pointJ.lat) * (pointI.lng - pointJ.lng)) /
          (pointI.lat - pointJ.lat);

      if (longitude < intersectionLongitude) {
        isInside = !isInside;
      }
    }
  }

  return isInside;
};
