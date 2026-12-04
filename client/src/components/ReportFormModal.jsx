import { useState, useEffect } from 'react';
import { MapPin, Upload, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { Modal } from './Modal.jsx';
import { HazardMap } from './HazardMap.jsx';
import { CATEGORY_LABELS } from './StatusBadge.jsx';

export function ReportFormModal({ open, onClose, zones = [], initialIncident = null, onSaved }) {
  const isEdit = Boolean(initialIncident);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('POTHOLE');
  const [severity, setSeverity] = useState('MEDIUM');
  const [addressLabel, setAddressLabel] = useState('');
  const [latitude, setLatitude] = useState(32.7016);
  const [longitude, setLongitude] = useState(73.9536);
  const [zoneId, setZoneId] = useState('');
  const [photo, setPhoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [dupeWarning, setDupeWarning] = useState([]);

  useEffect(() => {
    if (initialIncident) {
      setTitle(initialIncident.title || '');
      setDescription(initialIncident.description || '');
      setCategory(initialIncident.category || 'POTHOLE');
      setSeverity(initialIncident.severity || 'MEDIUM');
      setAddressLabel(initialIncident.addressLabel || '');
      setLatitude(Number(initialIncident.latitude));
      setLongitude(Number(initialIncident.longitude));
      setZoneId(String(initialIncident.zoneId || ''));
    } else {
      setTitle('');
      setDescription('');
      setCategory('POTHOLE');
      setSeverity('MEDIUM');
      setAddressLabel('');
      setLatitude(32.7016);
      setLongitude(73.9536);
      setZoneId('');
    }
    setPhoto(null);
    setError('');
    setDupeWarning([]);
  }, [initialIncident, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isEdit) {
        const res = await apiRequest(`/api/incidents/${initialIncident.id}`, {
          method: 'PUT',
          body: {
            title,
            description,
            category,
            severity,
            addressLabel,
            latitude: Number(latitude),
            longitude: Number(longitude),
            zoneId: zoneId ? Number(zoneId) : undefined,
          },
        });
        onSaved?.(res.incident, []);
        onClose();
      } else {
        const fd = new FormData();
        fd.append('title', title);
        fd.append('description', description);
        fd.append('category', category);
        fd.append('severity', severity);
        fd.append('addressLabel', addressLabel);
        fd.append('latitude', String(latitude));
        fd.append('longitude', String(longitude));
        if (zoneId) fd.append('zoneId', zoneId);
        if (photo) fd.append('photo', photo);

        const res = await apiRequest('/api/incidents', {
          method: 'POST',
          body: fd,
          isFormData: true,
        });
        if (res.potentialDuplicates?.length) {
          setDupeWarning(res.potentialDuplicates);
        }
        onSaved?.(res.incident, res.potentialDuplicates || []);
        onClose();
      }
    } catch (err) {
      setError(err.details?.length ? err.details.map((d) => `${d.field}: ${d.message}`).join(' · ') : err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Report ${initialIncident.trackingCode}` : 'Submit Geo-Tagged Hazard Report'}
      maxWidth={780}
    >
      {error && (
        <div className="alert alert-error" role="alert">
          <AlertTriangle size={17} />
          <span>{error}</span>
        </div>
      )}

      {dupeWarning.length > 0 && (
        <div className="alert alert-warning">
          <AlertTriangle size={17} />
          <span>
            Note: {dupeWarning.length} active report(s) of the same category already exist within 250m. Dispatchers will review for consolidation.
          </span>
        </div>
      )}

      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="rep-title">Hazard Title</label>
          <span className="field-hint">Concise summary (minimum 5 characters)</span>
          <input
            id="rep-title"
            type="text"
            required
            minLength={5}
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Broken streetlight on Eidgah Road, Mohalla Qasba, Lalamusa"
          />
          <span className="field-error-msg">Please enter a title of at least 5 characters.</span>
        </div>

        <div className="form-row-2">
          <div className="field">
            <label htmlFor="rep-cat">Hazard Category</label>
            <select id="rep-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="rep-sev">Severity Level</label>
            <select id="rep-sev" value={severity} onChange={(e) => setSeverity(e.target.value)}>
              <option value="LOW">Low — Minor inconvenience</option>
              <option value="MEDIUM">Medium — Needs scheduled repair</option>
              <option value="HIGH">High — Active safety risk</option>
              <option value="CRITICAL">Critical — Immediate hazard / outage</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="rep-desc">Detailed Description</label>
          <textarea
            id="rep-desc"
            rows={3}
            required
            minLength={10}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe exact lane/sidewalk impact, hazard size, or utility damage..."
          />
          <span className="field-error-msg">Please provide at least 10 characters of detail.</span>
        </div>

        <div className="field">
          <label>
            <MapPin size={14} style={{ verticalAlign: 'text-bottom' }} /> Click Map to Pin Hazard Location
          </label>
          <HazardMap
            height={220}
            zones={zones}
            selectedCoords={{ latitude: Number(latitude), longitude: Number(longitude) }}
            onPickCoords={({ latitude: lat, longitude: lng }) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />
        </div>

        <div className="form-row-2">
          <div className="field">
            <label htmlFor="rep-addr">Street Address / Landmark</label>
            <input
              id="rep-addr"
              type="text"
              required
              minLength={3}
              value={addressLabel}
              onChange={(e) => setAddressLabel(e.target.value)}
              placeholder="e.g., Main GT Road near Kaira Chowk, Lalamusa"
            />
            <span className="field-error-msg">Please enter a street address or nearby landmark.</span>
          </div>

          <div className="field">
            <label htmlFor="rep-zone">District Zone (Auto-matched if blank)</label>
            <select id="rep-zone" value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
              <option value="">Auto-detect nearest district zone</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.zoneCode} — {z.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row-2">
          <div className="field">
            <label htmlFor="rep-lat">Latitude</label>
            <input
              id="rep-lat"
              type="number"
              step="0.000001"
              required
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="rep-lng">Longitude</label>
            <input
              id="rep-lng"
              type="number"
              step="0.000001"
              required
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
            />
          </div>
        </div>

        {!isEdit && (
          <div className="field">
            <label htmlFor="rep-photo">
              <Upload size={14} style={{ verticalAlign: 'text-bottom' }} /> Initial Hazard Photo (Optional, JPEG/PNG/WebP ≤ 5MB)
            </label>
            <input
              id="rep-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => setPhoto(e.target.files?.[0] || null)}
            />
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Submit Hazard Report'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
