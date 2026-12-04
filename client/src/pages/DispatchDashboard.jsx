import { useEffect, useState, useCallback } from 'react';
import { Radio, RefreshCw, Plus, Users, Eye, MapPin } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { HazardMap } from '../components/HazardMap.jsx';
import { IncidentDetailModal } from '../components/IncidentDetailModal.jsx';
import { ReportFormModal } from '../components/ReportFormModal.jsx';
import { StatusBadge, CATEGORY_LABELS, SPECIALTY_LABELS, formatDateTime } from '../components/StatusBadge.jsx';

export function DispatchDashboard() {
  const [incidents, setIncidents] = useState([]);
  const [crews, setCrews] = useState([]);
  const [zones, setZones] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadAll = useCallback(async () => {
    const qs = new URLSearchParams();
    if (statusFilter !== 'ALL') qs.set('status', statusFilter);
    if (categoryFilter !== 'ALL') qs.set('category', categoryFilter);
    if (zoneFilter !== 'ALL') qs.set('zoneId', zoneFilter);
    if (search.trim()) qs.set('q', search.trim());

    const [incRes, crewRes, zoneRes] = await Promise.all([
      apiRequest(`/api/incidents?${qs.toString()}`),
      apiRequest('/api/crews'),
      apiRequest('/api/zones'),
    ]);
    setIncidents(incRes.incidents || []);
    setCrews(crewRes.crews || []);
    setZones(zoneRes.zones || []);
  }, [statusFilter, categoryFilter, zoneFilter, search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const waitingCount = incidents.filter((i) => ['SUBMITTED', 'TRIAGED', 'REOPENED'].includes(i.status)).length;
  const activeFieldCount = incidents.filter((i) => ['DISPATCHED', 'IN_PROGRESS'].includes(i.status)).length;

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Dispatch Control Center</h1>
          <p>Triage incoming hazards, merge spatial duplicates within 250m, and route available municipal crews.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button type="button" className="btn btn-secondary" onClick={loadAll}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setFormOpen(true)}>
            <Plus size={16} /> Log Hotline Incident
          </button>
        </div>
      </div>

      {/* Live Field Crew Workload Strip */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header" style={{ marginBottom: '0.75rem' }}>
          <h2 className="card-title">
            <Users size={17} /> Field Crew Availability &amp; Active Workload
          </h2>
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
            {waitingCount} awaiting dispatch · {activeFieldCount} currently in field
          </span>
        </div>
        <div className="kpi-grid" style={{ marginBottom: 0 }}>
          {crews.map((c) => {
            const pct = Math.min(100, Math.round((c.activeOrders / c.maxActiveOrders) * 100));
            return (
              <div key={c.id} className="kpi-card surface-subtle-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span className="mono-code">{c.crewCode}</span>
                  <StatusBadge value={c.status} />
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: 4 }}>{c.name}</div>
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: 8 }}>
                  {SPECIALTY_LABELS[c.specialty] || c.specialty} · {c.zoneCode}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 4 }}>
                  <span>Active Load</span>
                  <strong>{c.activeOrders} / {c.maxActiveOrders} orders</strong>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Dispatch Map */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">
            <MapPin size={17} /> Live Dispatch Operations Map
          </h2>
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
            Tip: Click CP-2026-0001 or CP-2026-0002 to test 250m Duplicate Merging
          </span>
        </div>
        <HazardMap pins={incidents} zones={zones} height={300} onSelectPin={(p) => setDetailId(p.id)} />
      </div>

      {/* Incident Queue */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Radio size={17} /> Municipal Incident Queue ({incidents.length})
          </h2>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            placeholder="Search tracking code, title, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 240, flex: '1 1 220px' }}
          />
          <select aria-label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="TRIAGED">Triaged</option>
            <option value="REOPENED">Reopened</option>
            <option value="DISPATCHED">Dispatched</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="PENDING_CONFIRMATION">Pending Confirmation</option>
            <option value="CLOSED">Closed</option>
            <option value="MERGED">Merged</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <select aria-label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="ALL">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select aria-label="District Zone" value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)}>
            <option value="ALL">All Zones</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{z.zoneCode} — {z.name}</option>
            ))}
          </select>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Dispatch incident queue">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Hazard &amp; Location</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assigned Crew</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((inc) => (
                <tr key={inc.id}>
                  <th scope="row">
                    <span className="mono-code">{inc.trackingCode}</span>
                    {inc.duplicateCount > 0 && (
                      <div style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 700 }}>
                        +{inc.duplicateCount} merged
                      </div>
                    )}
                  </th>
                  <td data-label="Hazard">
                    <div style={{ fontWeight: 600 }}>{inc.title}</div>
                    <div style={{ fontSize: '0.77rem', color: '#64748b' }}>
                      {inc.addressLabel} · {inc.zoneCode} · {formatDateTime(inc.createdAt)}
                    </div>
                  </td>
                  <td data-label="Category">{CATEGORY_LABELS[inc.category] || inc.category}</td>
                  <td data-label="Severity"><StatusBadge value={inc.severity} /></td>
                  <td data-label="Status"><StatusBadge value={inc.status} /></td>
                  <td data-label="Assigned Crew" style={{ fontSize: '0.82rem' }}>
                    {inc.activeCrewName ? (
                      <>
                        <div style={{ fontWeight: 600 }}>{inc.activeCrewName}</div>
                        <div className="mono-code" style={{ fontSize: '0.74rem' }}>{inc.activeOrderCode}</div>
                      </>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>Unassigned</span>
                    )}
                  </td>
                  <td data-label="Action">
                    <button
                      type="button"
                      className={`btn btn-sm ${['SUBMITTED', 'TRIAGED', 'REOPENED'].includes(inc.status) ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setDetailId(inc.id)}
                    >
                      <Eye size={14} />
                      {['SUBMITTED', 'TRIAGED', 'REOPENED'].includes(inc.status) ? 'Triage / Dispatch' : 'Inspect'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <IncidentDetailModal
        incidentId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        crews={crews}
        onUpdated={loadAll}
      />

      <ReportFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        zones={zones}
        onSaved={loadAll}
      />
    </div>
  );
}
