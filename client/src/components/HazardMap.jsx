import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const STATUS_COLORS = {
  SUBMITTED: '#0284c7',
  TRIAGED: '#7c3aed',
  DISPATCHED: '#2563eb',
  IN_PROGRESS: '#d97706',
  PENDING_CONFIRMATION: '#ea580c',
  CLOSED: '#059669',
  REOPENED: '#dc2626',
  MERGED: '#64748b',
  REJECTED: '#94a3b8',
};

export function HazardMap({
  pins = [],
  zones = [],
  height = 360,
  selectedCoords = null,
  onPickCoords = null,
  onSelectPin = null,
  center = [32.7006, 73.9574],
  zoom = 14,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const pickMarkerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (onPickCoords) {
      map.on('click', (e) => {
        const lat = Number(e.latlng.lat.toFixed(6));
        const lng = Number(e.latlng.lng.toFixed(6));
        onPickCoords({ latitude: lat, longitude: lng });
      });
    }

    // Ensure Leaflet recalculates size inside dialogs / flex layouts
    const timer = setTimeout(() => map.invalidateSize(), 120);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      pickMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    // Draw subtle district zone overlays around Lalamusa neighborhoods
    for (const z of zones) {
      L.circle([z.centerLat, z.centerLng], {
        radius: 420,
        color: '#0d7490',
        weight: 1.2,
        dashArray: '4,4',
        fillColor: '#0d7490',
        fillOpacity: 0.06,
      })
        .bindTooltip(`${z.zoneCode}: ${z.name} (SLA ${z.slaHours}h)`, { sticky: true })
        .addTo(layer);
    }

    // Draw incident pins
    for (const pin of pins) {
      if (pin.latitude == null || pin.longitude == null) continue;
      const color = STATUS_COLORS[pin.status] || '#0f2942';
      const marker = L.circleMarker([pin.latitude, pin.longitude], {
        radius: pin.severity === 'CRITICAL' ? 10 : 8,
        color: '#ffffff',
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.92,
      });

      const popupHtml = `
        <div style="font-family:Inter,sans-serif;min-width:185px;">
          <div style="font-family:monospace;font-size:11px;font-weight:700;color:#0f2942;">${pin.trackingCode || ''}</div>
          <div style="font-weight:700;font-size:13px;margin:2px 0;">${pin.title || ''}</div>
          <div style="font-size:11px;color:#475569;">${pin.addressLabel || ''}</div>
          <div style="margin-top:5px;font-size:11px;font-weight:700;color:${color};">
            ${(pin.status || '').replace(/_/g, ' ')} · ${pin.severity || ''}
          </div>
        </div>
      `;
      marker.bindPopup(popupHtml);
      if (onSelectPin) {
        marker.on('click', () => onSelectPin(pin));
      }
      marker.addTo(layer);
    }
  }, [pins, zones, onSelectPin]);

  // Draw selected coordinates pin in picker mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }
    if (selectedCoords && selectedCoords.latitude != null && selectedCoords.longitude != null) {
      pickMarkerRef.current = L.circleMarker([selectedCoords.latitude, selectedCoords.longitude], {
        radius: 10,
        color: '#0f2942',
        weight: 3,
        fillColor: '#06b6d4',
        fillOpacity: 0.95,
      })
        .bindTooltip('Selected Hazard Pin', { permanent: true, direction: 'top' })
        .addTo(map);
      map.panTo([selectedCoords.latitude, selectedCoords.longitude]);
    }
  }, [selectedCoords]);

  return (
    <div
      ref={containerRef}
      className="map-box"
      style={{ height: `${height}px` }}
      aria-label={onPickCoords ? 'Interactive map — click to pin hazard location' : 'Live civic hazard map'}
    />
  );
}
