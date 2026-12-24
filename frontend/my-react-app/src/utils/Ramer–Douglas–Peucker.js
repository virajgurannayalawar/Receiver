import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INPUT_CSV_PATH = path.resolve(__dirname, "../constants/campusBoundary.csv");
const OUTPUT_JS_PATH = path.resolve(__dirname, "../constants/CAMPUS_BOUNDARY.js");
const TOLERANCE_METERS = 10;

function readCoordinatesFromCSV(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");
  const lines = raw.trim().split(/\r?\n/);
  const coords = [];

  for (let i = 1; i < lines.length; i++) {
    const [latStr, lngStr] = lines[i].split(",");
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      coords.push({ lat, lng });
    }
  }
  return coords;
}

function toLocalMeters(coords) {
  const lat0 = coords.reduce((sum, p) => sum + p.lat, 0) / coords.length;
  const lng0 = coords.reduce((sum, p) => sum + p.lng, 0) / coords.length;
  const radLat0 = (lat0 * Math.PI) / 180;

  const mPerDegLat = 111132.92 - 559.82 * Math.cos(2 * radLat0);
  const mPerDegLng = 111412.84 * Math.cos(radLat0);

  return coords.map((p) => ({
    x: (p.lng - lng0) * mPerDegLng,
    y: (p.lat - lat0) * mPerDegLat,
  }));
}

function perpendicularDistance(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const norm = Math.hypot(dx, dy);

  if (norm === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  return Math.abs(dx * (a.y - p.y) - (a.x - p.x) * dy) / norm;
}

function rdpIndices(points, epsilon) {
  if (points.length < 3) return points.map((_, idx) => idx);

  const keep = new Array(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;

  const stack = [[0, points.length - 1]];

  while (stack.length > 0) {
    const [start, end] = stack.pop();
    if (end <= start + 1) continue;

    let maxDist = -1;
    let maxIdx = -1;

    for (let i = start + 1; i < end; i++) {
      const dist = perpendicularDistance(points[i], points[start], points[end]);
      if (dist > maxDist) {
        maxDist = dist;
        maxIdx = i;
      }
    }

    if (maxDist > epsilon) {
      keep[maxIdx] = true;
      stack.push([start, maxIdx], [maxIdx, end]);
    }
  }

  return keep.reduce((indices, isKept, idx) => {
    if (isKept) indices.push(idx);
    return indices;
  }, []);
}

function main() {
  const coords = readCoordinatesFromCSV(INPUT_CSV_PATH);
  if (coords.length < 3) {
    throw new Error("CSV must contain at least 3 valid coordinate rows.");
  }

  const localPts = toLocalMeters(coords);
  const keptIndices = rdpIndices(localPts, TOLERANCE_METERS);
  const simplified = keptIndices.map((idx) => coords[idx]);

  const bounds = coords.reduce(
    (acc, p) => ({
      minLat: Math.min(acc.minLat, p.lat),
      maxLat: Math.max(acc.maxLat, p.lat),
      minLng: Math.min(acc.minLng, p.lng),
      maxLng: Math.max(acc.maxLng, p.lng),
    }),
    {
      minLat: Infinity,
      maxLat: -Infinity,
      minLng: Infinity,
      maxLng: -Infinity,
    }
  );

  const polygonLines = simplified
    .map((p) => `  { lat: ${p.lat.toFixed(6)}, lng: ${p.lng.toFixed(6)} },`)
    .join("\n");

  const fileContent = ` 

export const CAMPUS_POLYGON = [
${polygonLines}
];

export const CAMPUS_BOUNDS = {
  minLat: ${bounds.minLat.toFixed(6)},
  maxLat: ${bounds.maxLat.toFixed(6)},
  minLng: ${bounds.minLng.toFixed(6)},
  maxLng: ${bounds.maxLng.toFixed(6)},
};
`;

  fs.mkdirSync(path.dirname(OUTPUT_JS_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_JS_PATH, fileContent, "utf-8");

  console.log(
    `Done! Reduced ${coords.length} points -> ${simplified.length} vertices.\nSaved to: ${OUTPUT_JS_PATH}`
  );
}

main();