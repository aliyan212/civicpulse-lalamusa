/**
 * Haversine great-circle distance in meters between two WGS84 coordinates.
 */
export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestZone(zones, lat, lng) {
  if (!zones.length) return null;
  let best = zones[0];
  let bestDist = Infinity;
  for (const z of zones) {
    const d = haversineMeters(lat, lng, Number(z.center_lat), Number(z.center_lng));
    if (d < bestDist) {
      bestDist = d;
      best = z;
    }
  }
  return best;
}

export function generateCode(prefix, sequenceNum) {
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(sequenceNum).padStart(4, '0')}`;
}
