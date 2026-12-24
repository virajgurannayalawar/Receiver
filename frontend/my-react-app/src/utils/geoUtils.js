import { CAMPUS_LANDMARKS } from "../constants/campusLandmarks";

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

export const isReceiverInsideCampus = (currentPosition, radiusMeters = 20) => {
  const mainGate = CAMPUS_LANDMARKS.find((landmark) => landmark.id === "main_gate");
  if (!mainGate) return false;

  return getDistanceInMeters(currentPosition, mainGate.coords) <= radiusMeters;
};
