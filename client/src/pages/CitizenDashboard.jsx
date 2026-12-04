import { useEffect, useState, useCallback } from 'react';
import { Plus, CheckCircle2, Eye, MapPin, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { HazardMap } from '../components/HazardMap.jsx';
import { ReportFormModal } from '../components/ReportFormModal.jsx';
import { IncidentDetailModal } from '../components/IncidentDetailModal.jsx';
import { StatusBadge, CATEGORY_LABELS, formatDateTime } from '../components/StatusBadge.jsx';

export function CitizenDashboard() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [zones, setZones] = useState([]);
  const [scopeMine, setScopeMine] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (scopeMine) qs.set('mine', 'true');
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      const [incRes, zRes] = await Promise.all([
        apiRequest(`/api/incidents?${qs.toString()}`),
        apiRequest('/api/zones'),
      ]);
      setIncidents(incRes.incidents || []);
      setZones(zRes.zones || []);
    } finally {
      setLoading(false);
    }
  }, [scopeMine, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pendingConfirmations = incidents.filter(
    (i) => i.status === 'PENDING_CONFIRMATION' && i.reporterId === user?.id
  );

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Citizen Hazard Portal</h1>
          <p>Submit geo-tagged utility &amp; road hazard reports, inspect field repair proof, and verify closures.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button type="button" className="btn btn-secondary" onClick={loadData}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingIncident(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Report New Hazard
          </button>
        </div>
      </div>

      {toast && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={17} />
          <span>{toast}</span>
        </div>
      )}

      {/* Action Banner for PENDING_CONFIRMATION reports */}
      {pendingConfirmations.length > 0 && (
        <div className="alert alert-warning" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <strong>Action Needed:</strong> {pendingConfirmations.length} of your reported hazard(s) have repair proof ready for your closure confirmation!
          </div>
          <button
            type="button"
            className="btn btn-amber btn-sm"
            onClick={() => setDetailId(pendingConfirmations[0].id)}
          >
            Review Proof &amp; Confirm ({pendingConfirmations[0].trackingCode})
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">{scopeMine ? 'My Reports' : 'Visible City Reports'}</div>
          <div className="kpi-value">{incidents.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Awaiting My Confirmation</div>
          <div className="kpi-value" style={{ color: '#c2410c' }}>{pendingConfirmations.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">In Progress / Dispatched</div>
          <div className="kpi-value" style={{ color: '#2563eb' }}>
            {incidents.filter((i) => ['DISPATCHED', 'IN_PROGRESS'].includes(i.status)).length}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Verified Closed</div>
          <div className="kpi-value" style={{ color: '#059669' }}>
            {incidents.filter((i) => i.status === 'CLOSED').length}
          </div>
        </div>
      </div>

      {/* Live Map */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h2 className="card-title">
            <MapPin size={17} /> Hazard Locations Map
          </h2>
          <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Click any marker to inspect details &amp; proofs</span>
        </div>
        <HazardMap pins={incidents} zones={zones} height={290} onSelectPin={(p) => setDetailId(p.id)} />
      </div>

      {/* Filter & Reports Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Hazard Reports</h2>
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`btn btn-sm ${scopeMine ? 'btn-navy' : 'btn-secondary'}`}
              onClick={() => setScopeMine(true)}
            >
              My Reports Only
            </button>
            <button
              type="button"
              className={`btn btn-sm ${!scopeMine ? 'btn-navy' : 'btn-secondary'}`}
              onClick={() => setScopeMine(false)}
            >
              All City Reports
            </button>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="TRIAGED">Triaged</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="PENDING_CONFIRMATION">Pending Confirmation</option>
              <option value="CLOSED">Closed</option>
              <option value="REOPENED">Reopened</option>
              <option value="MERGED">Merged</option>
            </select>
          </div>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Citizen hazard reports table">
          <table className="data-table">
            <caption>Showing {incidents.length} hazard report(s). Editable/deletable while SUBMITTED.</caption>
            <thead>
              <tr>
                <th>Tracking Code</th>
                <th>Title &amp; Address</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading && incidents.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                    No reports match this filter. Click "Report New Hazard" to submit one.
                  </td>
                </tr>
              )}
              {incidents.map((inc) => (
                <tr key={inc.id}>
                  <th scope="row">
                    <span className="mono-code">{inc.trackingCode}</span>
                  </th>
                  <td data-label="Hazard">
                    <div style={{ fontWeight: 600 }}>{inc.title}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {inc.addressLabel} · {inc.zoneCode}
                    </div>
                  </td>
                  <td data-label="Category">{CATEGORY_LABELS[inc.category] || inc.category}</td>
                  <td data-label="Severity">
                    <StatusBadge value={inc.severity} />
                  </td>
                  <td data-label="Status">
                    <StatusBadge value={inc.status} />
                  </td>
                  <td data-label="Updated" style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {formatDateTime(inc.updatedAt)}
                  </td>
                  <td data-label="Action">
                    <button
                      type="button"
                      className={`btn btn-sm ${inc.status === 'PENDING_CONFIRMATION' && inc.reporterId === user?.id ? 'btn-amber' : 'btn-secondary'}`}
                      onClick={() => setDetailId(inc.id)}
                    >
                      <Eye size={14} />
                      {inc.status === 'PENDING_CONFIRMATION' && inc.reporterId === user?.id ? 'Verify Proof' : 'Inspect'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ReportFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        zones={zones}
        initialIncident={editingIncident}
        onSaved={(saved, dupes) => {
          setToast(
            editingIncident
              ? `Updated report ${saved.trackingCode}.`
              : `Submitted ${saved.trackingCode}${dupes?.length ? ` (${dupes.length} nearby potential duplicate flagged for dispatch).` : '.'}`
          );
          loadData();
        }}
      />

      <IncidentDetailModal
        incidentId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        onUpdated={loadData}
        onEditRequest={(inc) => {
          setEditingIncident(inc);
          setFormOpen(true);
        }}
      />
    </div>
  );
}
