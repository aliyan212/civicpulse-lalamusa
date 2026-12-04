import { useEffect, useState, useCallback } from 'react';
import { Wrench, Camera, Play, CheckCircle2, AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { HazardMap } from '../components/HazardMap.jsx';
import { Modal } from '../components/Modal.jsx';
import { StatusBadge, CATEGORY_LABELS, formatDateTime } from '../components/StatusBadge.jsx';

export function FieldDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [proofs, setProofs] = useState([]);
  const [proofType, setProofType] = useState('AFTER');
  const [caption, setCaption] = useState('');
  const [photo, setPhoto] = useState(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    const res = await apiRequest('/api/dispatches');
    setOrders(res.dispatches || []);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrderModal = async (order) => {
    setSelectedOrder(order);
    setError('');
    setNotice('');
    setCaption('');
    setPhoto(null);
    setCompletionNotes('');
    setProofType(order.beforeProofCount === 0 ? 'BEFORE' : 'AFTER');
    try {
      const res = await apiRequest(`/api/dispatches/${order.id}/proofs`);
      setProofs(res.proofs || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const refreshOrderProofs = async (orderId) => {
    const [oRes, pRes] = await Promise.all([
      apiRequest('/api/dispatches'),
      apiRequest(`/api/dispatches/${orderId}/proofs`),
    ]);
    const list = oRes.dispatches || [];
    setOrders(list);
    setProofs(pRes.proofs || []);
    const updated = list.find((x) => x.id === orderId);
    if (updated) setSelectedOrder(updated);
  };

  const handleStatusChange = async (orderId, status, remarks = '') => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/dispatches/${orderId}/status`, {
        method: 'PATCH',
        body: { status, remarks },
      });
      setNotice(`Order transitioned to ${status}.`);
      await refreshOrderProofs(orderId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleProofUpload = async (e) => {
    e.preventDefault();
    if (!photo) {
      setError('Please choose a JPEG, PNG, or WebP photo file.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const fd = new FormData();
      fd.append('proofType', proofType);
      fd.append('caption', caption);
      if (selectedOrder.latitude != null) fd.append('capturedLat', String(selectedOrder.latitude));
      if (selectedOrder.longitude != null) fd.append('capturedLng', String(selectedOrder.longitude));
      fd.append('photo', photo);

      await apiRequest(`/api/dispatches/${selectedOrder.id}/proofs`, {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      setNotice(`Uploaded timestamped ${proofType} repair proof.`);
      setCaption('');
      setPhoto(null);
      await refreshOrderProofs(selectedOrder.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProof = async (proofId) => {
    setBusy(true);
    try {
      await apiRequest(`/api/proofs/${proofId}`, { method: 'DELETE' });
      await refreshOrderProofs(selectedOrder.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const activeOrders = orders.filter((o) => ['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'].includes(o.status));
  const completedOrders = orders.filter((o) => o.status === 'COMPLETED');

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Field Technician Work Console</h1>
          <p>
            Crew: <strong>{user?.crewCode ? `${user.crewCode} — ${user.crewName}` : 'Unassigned'}</strong> · Acknowledge dispatch orders, upload timestamped BEFORE/AFTER repair proofs, and submit for citizen verification.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadOrders}>
          <RefreshCw size={15} /> Refresh Orders
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Active Crew Orders</div>
          <div className="kpi-value" style={{ color: '#0d7490' }}>{activeOrders.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">In Progress On Site</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>
            {orders.filter((o) => o.status === 'IN_PROGRESS').length}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Completed by Crew</div>
          <div className="kpi-value" style={{ color: '#059669' }}>{completedOrders.length}</div>
        </div>
      </div>

      {/* Crew Map */}
      {orders.length > 0 && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>Assigned Hazard Sites</h2>
          <HazardMap
            pins={orders.map((o) => ({
              id: o.id,
              trackingCode: `${o.orderCode} (${o.trackingCode})`,
              title: o.incidentTitle,
              addressLabel: o.addressLabel,
              status: o.incidentStatus,
              severity: o.incidentSeverity,
              latitude: o.latitude,
              longitude: o.longitude,
            }))}
            height={260}
          />
        </div>
      )}

      {/* Orders Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Wrench size={17} /> Crew Dispatch Orders ({orders.length})
          </h2>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Field technician dispatch orders">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order / Incident</th>
                <th>Hazard Site</th>
                <th>Priority</th>
                <th>Order Status</th>
                <th>Proofs (B / A)</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                    No dispatch orders currently assigned to your crew.
                  </td>
                </tr>
              )}
              {orders.map((o) => (
                <tr key={o.id}>
                  <th scope="row">
                    <div className="mono-code">{o.orderCode}</div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{o.trackingCode}</div>
                  </th>
                  <td data-label="Hazard Site">
                    <div style={{ fontWeight: 600 }}>{o.incidentTitle}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {CATEGORY_LABELS[o.incidentCategory]} · {o.addressLabel}
                    </div>
                  </td>
                  <td data-label="Priority"><StatusBadge value={o.priority} /></td>
                  <td data-label="Status"><StatusBadge value={o.status} /></td>
                  <td data-label="Proofs">
                    <span className="mono-code">{o.beforeProofCount}B / {o.afterProofCount}A</span>
                  </td>
                  <td data-label="Action">
                    <button
                      type="button"
                      className={`btn btn-sm ${o.status === 'COMPLETED' ? 'btn-secondary' : 'btn-primary'}`}
                      onClick={() => openOrderModal(o)}
                    >
                      <Camera size={14} /> {o.status === 'COMPLETED' ? 'View Proofs' : 'Execute & Upload Proof'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Field Execution & Proof Upload Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `${selectedOrder.orderCode} — ${selectedOrder.incidentTitle}` : 'Dispatch Order'}
        maxWidth={820}
      >
        {selectedOrder && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {error && (
              <div className="alert alert-error" role="alert">
                <AlertTriangle size={17} />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="alert alert-success" role="status">
                <CheckCircle2 size={17} />
                <span>{notice}</span>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <StatusBadge value={selectedOrder.status} />
              <StatusBadge value={selectedOrder.priority} />
              <span className="badge badge-routine">{selectedOrder.trackingCode}</span>
              <span className="badge badge-routine">{selectedOrder.zoneName}</span>
            </div>

            <div className="card surface-subtle-card" style={{ padding: '0.9rem' }}>
              <div style={{ fontSize: '0.86rem' }}><strong>Site Address:</strong> {selectedOrder.addressLabel}</div>
              <div style={{ fontSize: '0.86rem', marginTop: 4 }}>
                <strong>Dispatcher Instructions:</strong> {selectedOrder.dispatchNotes || 'Standard municipal repair procedure.'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>
                Dispatched by {selectedOrder.dispatcherName} · {formatDateTime(selectedOrder.createdAt)}
              </div>
            </div>

            {/* Step Action Controls */}
            {['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS'].includes(selectedOrder.status) && (
              <div className="card callout-teal">
                <h3 className="card-title" style={{ marginBottom: '0.65rem' }}>
                  Step 1 — Update On-Site Status
                </h3>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
                  {selectedOrder.status === 'ASSIGNED' && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={busy}
                      onClick={() => handleStatusChange(selectedOrder.id, 'ACCEPTED')}
                    >
                      Acknowledge Order (ACCEPTED)
                    </button>
                  )}
                  {['ASSIGNED', 'ACCEPTED'].includes(selectedOrder.status) && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={() => handleStatusChange(selectedOrder.id, 'IN_PROGRESS')}
                    >
                      <Play size={15} /> Start Repair (IN_PROGRESS)
                    </button>
                  )}
                </div>

                <h3 className="card-title" style={{ marginBottom: '0.55rem' }}>
                  Step 2 — Upload Timestamped BEFORE / AFTER Repair Proof
                </h3>
                <form onSubmit={handleProofUpload} className="form-grid" style={{ marginBottom: '1rem' }}>
                  <div className="form-row-2">
                    <div className="field">
                      <label htmlFor="prf-type">Proof Type</label>
                      <select id="prf-type" value={proofType} onChange={(e) => setProofType(e.target.value)}>
                        <option value="BEFORE">BEFORE Repair Photo</option>
                        <option value="AFTER">AFTER Repair Photo (Required to Complete)</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="prf-file">Photo File (JPEG/PNG/WebP ≤ 5MB)</label>
                      <input
                        id="prf-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        required
                        onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="prf-cap">Technical Repair Caption</label>
                    <input
                      id="prf-cap"
                      type="text"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="e.g., Cold-planed & compacted hot asphalt patch flush with curb"
                    />
                  </div>
                  <div>
                    <button type="submit" className="btn btn-navy btn-sm" disabled={busy}>
                      <Camera size={14} /> Upload {proofType} Proof
                    </button>
                  </div>
                </form>

                <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
                  Step 3 — Mark Repair Complete &amp; Notify Citizen
                </h3>
                <div className="field" style={{ marginBottom: '0.6rem' }}>
                  <label htmlFor="comp-notes">Completion Summary</label>
                  <input
                    id="comp-notes"
                    type="text"
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                    placeholder="Optional final work notes for citizen review..."
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={busy}
                  onClick={() => handleStatusChange(selectedOrder.id, 'COMPLETED', completionNotes)}
                >
                  <CheckCircle2 size={15} /> Complete Order (Transition → PENDING_CONFIRMATION)
                </button>
                {selectedOrder.afterProofCount < 1 && (
                  <p style={{ margin: '0.45rem 0 0', fontSize: '0.78rem', color: '#92400e' }}>
                    Note: Server enforces uploading at least 1 AFTER photo before completion succeeds.
                  </p>
                )}
              </div>
            )}

            {/* Existing Proof Gallery */}
            <div className="card" style={{ padding: '1rem' }}>
              <h3 className="card-title" style={{ marginBottom: '0.7rem' }}>
                Uploaded Proofs ({proofs.length})
              </h3>
              {proofs.length ? (
                <div className="proof-grid">
                  {proofs.map((p) => (
                    <div key={p.id} className="proof-card">
                      <img src={p.imageUrl} alt={`${p.proofType} proof`} />
                      <div className="proof-card-meta">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className={`badge ${p.proofType === 'AFTER' ? 'badge-closed' : 'badge-in_progress'}`}>
                            {p.proofType}
                          </span>
                          {selectedOrder.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.18rem 0.45rem' }}
                              onClick={() => handleDeleteProof(p.id)}
                              title="Remove proof"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                        <div style={{ marginTop: 4 }}>{p.caption || 'Field photo'}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{formatDateTime(p.capturedAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>No proofs uploaded for this order yet.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
