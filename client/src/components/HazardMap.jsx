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
  height = null,
  size = 'md',
  selectedCoords = null,
  onPickCoords = null,
  onSelectPin = null,
  center = [32.7016, 73.9536],
  zoom = 15,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const pickMarkerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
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

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(el);

    const timer = setTimeout(() => map.invalidateSize({ animate: false }), 150);

    return () => {
      clearTimeout(timer);
      ro.disconnect();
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

    for (const z of zones) {
      L.circle([z.centerLat, z.centerLng], {
        radius: 260,
        color: '#0891b2',
        weight: 1.2,
        dashArray: '4,4',
        fillColor: '#0891b2',
        fillOpacity: 0.07,
      })
        .bindTooltip(`${z.zoneCode}: ${z.name} (SLA ${z.slaHours}h)`, { sticky: true })
        .addTo(layer);
    }

    for (const pin of pins) {
      if (pin.latitude == null || pin.longitude == null) continue;
      const color = STATUS_COLORS[pin.status] || '#0c1f35';
      const marker = L.circleMarker([pin.latitude, pin.longitude], {
        radius: pin.severity === 'CRITICAL' ? 10 : 8,
        color: '#ffffff',
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.94,
      });

      const popupHtml = `
        <div style="font-family:Inter,sans-serif;min-width:180px;color:#0f172a;">
          <div style="font-family:monospace;font-size:11px;font-weight:700;color:#0c1f35;">${pin.trackingCode || ''}</div>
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
        color: '#0c1f35',
        weight: 3,
        fillColor: '#06b6d4',
        fillOpacity: 0.95,
      })
        .bindTooltip('Selected Hazard Pin', { permanent: true, direction: 'top' })
        .addTo(map);
      map.panTo([selectedCoords.latitude, selectedCoords.longitude]);
    }
  }, [selectedCoords]);

  const sizeClass = height ? '' : `map-responsive-${size}`;

  return (
    <div
      ref={containerRef}
      className={`map-box ${sizeClass}`}
      style={height ? { height: `${height}px` } : undefined}
      aria-label={onPickCoords ? 'Interactive Lalamusa map — click to pin hazard location' : 'Live Lalamusa civic hazard map'}
    />
  );
}
