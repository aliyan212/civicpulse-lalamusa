export const CATEGORY_LABELS = {
  POTHOLE: 'Pothole',
  STREETLIGHT: 'Streetlight',
  WATER_LEAK: 'Water Leak',
  DRAINAGE: 'Drainage',
  TRAFFIC_SIGNAL: 'Traffic Signal',
  ROAD_DEBRIS: 'Road Debris',
};

export const ROLE_LABELS = {
  CITIZEN: 'Citizen',
  DISPATCH_OFFICER: 'Dispatch Officer',
  FIELD_TECHNICIAN: 'Field Technician',
  MUNICIPAL_ADMIN: 'Municipal Admin',
};

export const SPECIALTY_LABELS = {
  ROAD_REPAIR: 'Road Repair',
  ELECTRICAL: 'Electrical / Signals',
  WATER_UTILITY: 'Water Utility',
  DRAINAGE_GENERAL: 'Drainage & General',
};

export function formatLabel(val) {
  if (!val) return '—';
  return String(val)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusBadge({ value }) {
  const key = String(value || '').toLowerCase();
  return <span className={`badge badge-${key}`}>{formatLabel(value)}</span>;
}

export function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
