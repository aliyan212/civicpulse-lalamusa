import { useEffect, useState, useCallback } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  GitMerge,
  Send,
  XCircle,
  AlertTriangle,
  Clock,
  Camera,
  Trash2,
  Edit3,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Modal } from './Modal.jsx';
import { HazardMap } from './HazardMap.jsx';
import { StatusBadge, CATEGORY_LABELS, ROLE_LABELS, formatDateTime } from './StatusBadge.jsx';

export function IncidentDetailModal({ incidentId, open, onClose, crews = [], onUpdated, onEditRequest }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Dispatch form state
  const [selectedCrewId, setSelectedCrewId] = useState('');
  const [priority, setPriority] = useState('URGENT');
  const [dispatchNotes, setDispatchNotes] = useState('');

  // Merge state
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeRemarks, setMergeRemarks] = useState('');

  // Reject state
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);

  // Citizen confirmation state
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!incidentId || !open) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/incidents/${incidentId}`);
      setData(res);
      if (res.potentialDuplicates?.length && !mergeTargetId) {
        setMergeTargetId(String(res.potentialDuplicates[0].id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [incidentId, open]);

  useEffect(() => {
    setNotice('');
    setShowRejectBox(false);
    setRejectReason('');
    setFeedback('');
    setDispatchNotes('');
    loadDetail();
  }, [loadDetail]);

  const inc = data?.incident;
  const isStaff = ['DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'].includes(user?.role);
  const isOwner = inc && user && inc.reporterId === user.id;

  const handleTriage = async (newSeverity) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/incidents/${inc.id}`, {
        method: 'PUT',
        body: { severity: newSeverity, status: 'TRIAGED', remarks: `Triaged as ${newSeverity} severity.` },
      });
      setNotice('Incident triaged and ready for crew dispatch.');
      await loadDetail();
      onUpdated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!selectedCrewId) {
      setError('Select an available Field Crew to dispatch.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/dispatches', {
        method: 'POST',
        body: {
          incidentId: inc.id,
          crewId: Number(selectedCrewId),
          priority,
          dispatchNotes,
        },
      });
      setNotice(`Dispatched order ${res.dispatchOrder.orderCode} to ${res.dispatchOrder.crewName}.`);
      setDispatchNotes('');
      await loadDetail();
      onUpdated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleMerge = async (e) => {
    e.preventDefault();
    if (!mergeTargetId) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest(`/api/incidents/${inc.id}/merge`, {
        method: 'POST',
        body: { masterIncidentId: Number(mergeTargetId), remarks: mergeRemarks },
      });
      setNotice(`Merged ${inc.trackingCode} into master incident ${res.master.trackingCode}.`);
      await loadDetail();
      onUpdated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/incidents/${inc.id}/reject`, {
        method: 'PATCH',
        body: { reason: rejectReason },
      });
      setNotice('Incident marked as REJECTED.');
      setShowRejectBox(false);
      await loadDetail();
      onUpdated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async (action) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/incidents/${inc.id}/confirm`, {
        method: 'POST',
        body: { action, feedback },
      });
      setNotice(
        action === 'CLOSE'
          ? 'Thank you! Incident closure verified and permanently logged.'
          : 'Incident reopened and returned to the Dispatch Officer queue.'
      );
      await loadDetail();
      onUpdated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete report ${inc.trackingCode}?`)) return;
    setBusy(true);
    try {
      await apiRequest(`/api/incidents/${inc.id}`, { method: 'DELETE' });
      onUpdated?.();
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={inc ? `${inc.trackingCode} — ${inc.title}` : 'Incident Details'}
      maxWidth={920}
    >
      {loading && (
        <div style={{ display: 'grid', gap: '0.75rem' }} aria-busy="true">
          <div className="skeleton" style={{ height: 46 }} />
          <div className="skeleton" style={{ height: 180 }} />
          <div className="skeleton" style={{ height: 90 }} />
        </div>
      )}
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

      {inc && (
        <div style={{ display: 'grid', gap: '1.1rem' }}>
          {/* Visual 6-Step Multi-Stage Lifecycle Stepper */}
          {!['MERGED', 'REJECTED'].includes(inc.status) && (() => {
            const steps = [
              { key: 'SUBMITTED', label: 'Submitted' },
              { key: 'TRIAGED', label: 'Triaged' },
              { key: 'DISPATCHED', label: 'Dispatched' },
              { key: 'IN_PROGRESS', label: 'In Repair' },
              { key: 'PENDING_CONFIRMATION', label: 'Proof Ready' },
              { key: 'CLOSED', label: 'Closed' },
            ];
            const effectiveStatus = inc.status === 'REOPENED' ? 'TRIAGED' : inc.status;
            const currentIdx = Math.max(0, steps.findIndex((s) => s.key === effectiveStatus));
            return (
              <div className="stepper" aria-label="Incident lifecycle progress">
                {steps.map((s, idx) => {
                  const state = idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : '';
                  return (
                    <div key={s.key} className={`step-node ${state}`}>
                      <span className="step-dot">{idx < currentIdx ? '✓' : idx + 1}</span>
                      <span>{s.label}</span>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* Summary Badges & Owner Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <StatusBadge value={inc.status} />
              <StatusBadge value={inc.severity} />
              <span className="badge badge-routine">{CATEGORY_LABELS[inc.category] || inc.category}</span>
              <span className="badge badge-routine">{inc.zoneCode} · {inc.zoneName}</span>
              {inc.duplicateCount > 0 && (
                <span className="badge badge-urgent">+{inc.duplicateCount} Merged Report(s)</span>
              )}
              {inc.mergedIntoCode && (
                <span className="badge badge-merged">Merged into {inc.mergedIntoCode}</span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.45rem' }}>
              {((isOwner && inc.status === 'SUBMITTED') || user?.role === 'MUNICIPAL_ADMIN') && (
                <>
                  {onEditRequest && (isOwner || isStaff) && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        onClose();
                        onEditRequest(inc);
                      }}
                    >
                      <Edit3 size={14} /> Edit
                    </button>
                  )}
                  <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={handleDelete}>
                    <Trash2 size={14} /> Delete
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Core Description + Map */}
          <div className="grid-2">
            <div className="surface-subtle">
              <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>Hazard Details</h3>
              <p style={{ margin: '0 0 0.7rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{inc.description}</p>
              <div className="muted-text" style={{ fontSize: '0.82rem', display: 'grid', gap: '0.3rem' }}>
                <div><strong className="heading-text">Location:</strong> {inc.addressLabel}</div>
                <div><strong className="heading-text">Coordinates:</strong> <span className="mono-code">{inc.latitude.toFixed(5)}, {inc.longitude.toFixed(5)}</span></div>
                <div><strong className="heading-text">Reported By:</strong> {inc.reporterName} ({formatDateTime(inc.createdAt)})</div>
                {inc.citizenFeedback && (
                  <div className="alert alert-success" style={{ margin: '0.45rem 0 0', padding: '0.55rem 0.75rem' }}>
                    <span><strong>Citizen Feedback:</strong> {inc.citizenFeedback}</span>
                  </div>
                )}
              </div>
              {inc.initialPhotoUrl && (
                <div style={{ marginTop: '0.75rem' }}>
                  <div className="muted-text" style={{ fontSize: '0.74rem', fontWeight: 700, marginBottom: 4 }}>INITIAL CITIZEN PHOTO</div>
                  <img
                    src={inc.initialPhotoUrl}
                    alt="Initial hazard report"
                    style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-color)' }}
                  />
                </div>
              )}
            </div>

            <div>
              <HazardMap pins={[inc]} size="sm" center={[inc.latitude, inc.longitude]} zoom={15} />
            </div>
          </div>

          {/* CITIZEN ACTION: Confirm Closure or Reopen (UC-06 / UC-10) */}
          {(isOwner || user?.role === 'MUNICIPAL_ADMIN') && inc.status === 'PENDING_CONFIRMATION' && (
            <div className="card callout-amber">
              <h3 className="card-title" style={{ marginBottom: '0.45rem' }}>
                <CheckCircle2 size={17} /> Repair Completed — Citizen Closure Verification Required
              </h3>
              <p className="muted-text" style={{ margin: '0 0 0.75rem', fontSize: '0.88rem' }}>
                Inspect the timestamped BEFORE and AFTER field photos below. Confirm to close this hazard permanently, or reopen if the issue persists.
              </p>
              <div className="field" style={{ marginBottom: '0.75rem' }}>
                <label htmlFor="citizen-fb">Confirmation Note / Reopen Reason</label>
                <textarea
                  id="citizen-fb"
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Optional for closure; required if reopening..."
                />
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-success" disabled={busy} onClick={() => handleConfirm('CLOSE')}>
                  <CheckCircle2 size={15} /> Confirm Fixed &amp; Close
                </button>
                <button type="button" className="btn btn-danger" disabled={busy} onClick={() => handleConfirm('REOPEN')}>
                  <RotateCcw size={15} /> Dispute &amp; Reopen Ticket
                </button>
              </div>
            </div>
          )}

          {/* DISPATCH OFFICER ACTIONS: Duplicate Merge (UC-03), Triage, Assign Crew (UC-04), Reject */}
          {isStaff && ['SUBMITTED', 'TRIAGED', 'REOPENED'].includes(inc.status) && (
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              {/* Nearby Duplicate Detection Banner */}
              {data.potentialDuplicates?.length > 0 && (
                <div className="card callout-amber">
                  <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
                    <GitMerge size={17} /> Spatial Duplicate Alert ({data.potentialDuplicates.length} nearby match within 250m)
                  </h3>
                  <form onSubmit={handleMerge} style={{ display: 'grid', gap: '0.65rem' }}>
                    <div className="form-row-2">
                      <div className="field">
                        <label htmlFor="merge-master">Merge {inc.trackingCode} INTO Master Incident:</label>
                        <select
                          id="merge-master"
                          value={mergeTargetId}
                          onChange={(e) => setMergeTargetId(e.target.value)}
                        >
                          {data.potentialDuplicates.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.trackingCode} ({d.distanceMeters}m away) — {d.title} [{d.status}]
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="merge-note">Consolidation Remarks</label>
                        <input
                          id="merge-note"
                          type="text"
                          value={mergeRemarks}
                          onChange={(e) => setMergeRemarks(e.target.value)}
                          placeholder="e.g., Same pothole reported by neighboring commuter"
                        />
                      </div>
                    </div>
                    <div>
                      <button type="submit" className="btn btn-amber btn-sm" disabled={busy}>
                        <GitMerge size={14} /> Merge Duplicate into Master
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Crew Assignment Form */}
              <div className="card callout-teal">
                <div className="card-header" style={{ marginBottom: '0.65rem' }}>
                  <h3 className="card-title">
                    <Send size={16} /> Assign Field Crew &amp; Issue Dispatch Order
                  </h3>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {inc.status === 'SUBMITTED' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busy}
                        onClick={() => handleTriage(inc.severity)}
                      >
                        Mark Triaged
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowRejectBox((v) => !v)}
                    >
                      <XCircle size={14} /> Reject Report
                    </button>
                  </div>
                </div>

                {showRejectBox && (
                  <form onSubmit={handleReject} style={{ marginBottom: '0.9rem', padding: '0.75rem', background: '#fef2f2', borderRadius: 8 }}>
                    <div className="field" style={{ marginBottom: '0.5rem' }}>
                      <label htmlFor="rej-reason">Rejection Reason (Mandatory)</label>
                      <input
                        id="rej-reason"
                        type="text"
                        required
                        minLength={5}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="e.g., Private property driveway outside municipal jurisdiction"
                      />
                    </div>
                    <button type="submit" className="btn btn-danger btn-sm" disabled={busy}>
                      Confirm Rejection
                    </button>
                  </form>
                )}

                <form onSubmit={handleDispatch} style={{ display: 'grid', gap: '0.7rem' }}>
                  <div className="form-row-2">
                    <div className="field">
                      <label htmlFor="disp-crew">Field Crew</label>
                      <select
                        id="disp-crew"
                        required
                        value={selectedCrewId}
                        onChange={(e) => setSelectedCrewId(e.target.value)}
                      >
                        <option value="">Select available crew...</option>
                        {crews.map((c) => (
                          <option
                            key={c.id}
                            value={c.id}
                            disabled={c.status === 'OFF_DUTY' || c.activeOrders >= c.maxActiveOrders}
                          >
                            {c.crewCode} — {c.name} ({c.specialty}, Load {c.activeOrders}/{c.maxActiveOrders}) [{c.status}]
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="disp-prio">Dispatch Priority</label>
                      <select id="disp-prio" value={priority} onChange={(e) => setPriority(e.target.value)}>
                        <option value="ROUTINE">Routine</option>
                        <option value="URGENT">Urgent</option>
                        <option value="EMERGENCY">Emergency</option>
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="disp-notes">Crew Instructions</label>
                    <input
                      id="disp-notes"
                      type="text"
                      value={dispatchNotes}
                      onChange={(e) => setDispatchNotes(e.target.value)}
                      placeholder="Equipment notes, traffic cones, shutoff location..."
                    />
                  </div>
                  <div>
                    <button type="submit" className="btn btn-primary" disabled={busy}>
                      <Send size={15} /> Create Dispatch Order
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Before / After Resolution Proofs */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 className="card-title" style={{ marginBottom: '0.7rem' }}>
              <Camera size={16} /> Timestamped Field Resolution Proofs ({data.proofs?.length || 0})
            </h3>
            {data.proofs?.length ? (
              <div className="proof-grid">
                {data.proofs.map((p) => (
                  <div key={p.id} className="proof-card">
                    <img src={p.imageUrl} alt={`${p.proofType} repair proof`} />
                    <div className="proof-card-meta">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span className={`badge ${p.proofType === 'AFTER' ? 'badge-closed' : 'badge-in_progress'}`}>
                          {p.proofType}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{formatDateTime(p.capturedAt)}</span>
                      </div>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{p.caption || 'Field photo proof'}</div>
                      <div className="muted-text" style={{ fontSize: '0.74rem', marginTop: 2 }}>
                        By {p.uploadedByName} · {p.orderCode}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.88rem' }}>
                No repair proof photos uploaded yet. Field Technicians attach timestamped BEFORE/AFTER photos during execution.
              </p>
            )}
          </div>

          {/* Audit Status History Timeline */}
          <div className="card" style={{ padding: '1rem' }}>
            <h3 className="card-title" style={{ marginBottom: '0.75rem' }}>
              <Clock size={16} /> Immutable Status Audit Trail ({data.history?.length || 0})
            </h3>
            <ul className="timeline">
              {data.history?.map((h) => (
                <li key={h.id}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {h.fromStatus && (
                      <>
                        <StatusBadge value={h.fromStatus} />
                        <span style={{ color: '#64748b' }}>→</span>
                      </>
                    )}
                    <StatusBadge value={h.toStatus} />
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {formatDateTime(h.changedAt)} · <strong>{h.changedByName}</strong> ({ROLE_LABELS[h.changedByRole] || h.changedByRole})
                    </span>
                  </div>
                  {h.remarks && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{h.remarks}</div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}
