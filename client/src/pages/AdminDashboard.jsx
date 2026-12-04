import { useEffect, useState, useCallback } from 'react';
import { BarChart3, Map, Users, Shield, Plus, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { StatusBadge, CATEGORY_LABELS, SPECIALTY_LABELS } from '../components/StatusBadge.jsx';

export function AdminDashboard() {
  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [zones, setZones] = useState([]);
  const [crews, setCrews] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Zone form (Lalamusa defaults)
  const [zCode, setZCode] = useState('');
  const [zName, setZName] = useState('');
  const [zSummary, setZSummary] = useState('');
  const [zLat, setZLat] = useState('32.7060');
  const [zLng, setZLng] = useState('73.9530');
  const [zSla, setZSla] = useState('36');

  // Crew form
  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cSpec, setCSpec] = useState('ROAD_REPAIR');
  const [cZone, setCZone] = useState('');
  const [cMax, setCMax] = useState('3');

  const loadAll = useCallback(async () => {
    try {
      const [aRes, zRes, cRes, uRes] = await Promise.all([
        apiRequest('/api/admin/analytics'),
        apiRequest('/api/zones'),
        apiRequest('/api/crews'),
        apiRequest('/api/admin/users'),
      ]);
      setAnalytics(aRes);
      setZones(zRes.zones || []);
      setCrews(cRes.crews || []);
      setUsers(uRes.users || []);
      if (zRes.zones?.length && !cZone) setCZone(String(zRes.zones[0].id));
    } catch (err) {
      setError(err.message);
    }
  }, [cZone]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateZone = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/zones', {
        method: 'POST',
        body: {
          zoneCode: zCode,
          name: zName,
          boundarySummary: zSummary,
          centerLat: Number(zLat),
          centerLng: Number(zLng),
          slaHours: Number(zSla),
        },
      });
      setZCode('');
      setZName('');
      setZSummary('');
      setNotice('District zone created.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteZone = async (id) => {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/zones/${id}`, { method: 'DELETE' });
      setNotice('District zone removed.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCrew = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/crews', {
        method: 'POST',
        body: {
          crewCode: cCode,
          name: cName,
          specialty: cSpec,
          zoneId: Number(cZone),
          maxActiveOrders: Number(cMax),
        },
      });
      setCCode('');
      setCName('');
      setNotice('Field crew created.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCrewStatus = async (id, status) => {
    setError('');
    try {
      await apiRequest(`/api/crews/${id}`, { method: 'PATCH', body: { status } });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCrew = async (id) => {
    setError('');
    try {
      await apiRequest(`/api/crews/${id}`, { method: 'DELETE' });
      setNotice('Field crew removed.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUserUpdate = async (userId, patch) => {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/admin/users/${userId}`, { method: 'PATCH', body: patch });
      setNotice('User account updated.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const s = analytics?.summary || {};

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Municipal Administration &amp; SLA Analytics</h1>
          <p>Oversee district SLA compliance, manage field crews and zones, and administer RBAC user roles.</p>
        </div>
      </div>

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

      <div className="tabs" role="tablist">
        <button type="button" className={`tab-btn ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>
          <BarChart3 size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} /> SLA &amp; KPI Analytics
        </button>
        <button type="button" className={`tab-btn ${tab === 'zones' ? 'active' : ''}`} onClick={() => setTab('zones')}>
          <Map size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} /> District Zones ({zones.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'crews' ? 'active' : ''}`} onClick={() => setTab('crews')}>
          <Users size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} /> Field Crews ({crews.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
          <Shield size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} /> Users &amp; RBAC ({users.length})
        </button>
      </div>

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && analytics && (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            <div className="kpi-card">
              <div className="kpi-label">Total Incidents</div>
              <div className="kpi-value">{s.totalIncidents}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Open / Active</div>
              <div className="kpi-value" style={{ color: '#c2410c' }}>{s.openActive}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Pending Confirmation</div>
              <div className="kpi-value" style={{ color: '#d97706' }}>{s.pendingConfirmation}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Verified Closed</div>
              <div className="kpi-value" style={{ color: '#059669' }}>{s.closed}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Duplicates Merged</div>
              <div className="kpi-value" style={{ color: '#0d7490' }}>{s.mergedDuplicates}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Resolution Rate</div>
              <div className="kpi-value" style={{ color: '#0f2942' }}>{s.resolutionRatePercent}%</div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>Incidents by Hazard Category</h2>
              <div style={{ display: 'grid', gap: '0.7rem' }}>
                {analytics.byCategory.map((c) => {
                  const pct = s.totalIncidents ? Math.round((c.count / s.totalIncidents) * 100) : 0;
                  return (
                    <div key={c.category}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                        <strong>{CATEGORY_LABELS[c.category] || c.category}</strong>
                        <span>{c.count} ({pct}%)</span>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <h2 className="card-title" style={{ marginBottom: '0.9rem' }}>District Zone Workload &amp; SLA Targets</h2>
              <div className="table-wrapper" tabIndex={0} role="region" aria-label="Zone workload">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Zone</th>
                      <th>SLA</th>
                      <th>Active</th>
                      <th>Resolved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.byZone.map((z) => (
                      <tr key={z.id}>
                        <th scope="row">
                          <div className="mono-code">{z.zoneCode}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{z.name}</div>
                        </th>
                        <td data-label="SLA">{z.slaHours}h</td>
                        <td data-label="Active"><strong>{z.activeIncidents}</strong></td>
                        <td data-label="Resolved" style={{ color: '#059669', fontWeight: 700 }}>{z.resolvedIncidents}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DISTRICT ZONES CRUD */}
      {tab === 'zones' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>
              <Plus size={16} /> Create District Zone
            </h2>
            <form className="form-grid" onSubmit={handleCreateZone}>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="z-code">Zone Code</label>
                  <input id="z-code" required value={zCode} onChange={(e) => setZCode(e.target.value)} placeholder="ZN-KHAR" />
                </div>
                <div className="field">
                  <label htmlFor="z-sla">SLA Target (Hours)</label>
                  <input id="z-sla" type="number" min={4} max={720} required value={zSla} onChange={(e) => setZSla(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="z-name">Zone Name</label>
                <input id="z-name" required value={zName} onChange={(e) => setZName(e.target.value)} placeholder="Kharian Road & Chak Sikandar" />
              </div>
              <div className="field">
                <label htmlFor="z-sum">Boundary Summary</label>
                <input id="z-sum" required value={zSummary} onChange={(e) => setZSummary(e.target.value)} placeholder="Kharian Road Bypass to Chak Sikandar" />
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="z-lat">Center Lat</label>
                  <input id="z-lat" type="number" step="0.0001" required value={zLat} onChange={(e) => setZLat(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="z-lng">Center Lng</label>
                  <input id="z-lng" type="number" step="0.0001" required value={zLng} onChange={(e) => setZLng(e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary">Create Zone</button>
            </form>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>Configured District Zones</h2>
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="District zones">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code &amp; Name</th>
                    <th>SLA</th>
                    <th>Links</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((z) => (
                    <tr key={z.id}>
                      <th scope="row">
                        <div className="mono-code">{z.zoneCode}</div>
                        <div style={{ fontWeight: 600 }}>{z.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{z.boundarySummary}</div>
                      </th>
                      <td data-label="SLA">{z.slaHours}h</td>
                      <td data-label="Links" style={{ fontSize: '0.78rem' }}>
                        {z.incidentCount} inc · {z.crewCount} crew
                      </td>
                      <td data-label="Action">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={z.incidentCount > 0 || z.crewCount > 0}
                          onClick={() => handleDeleteZone(z.id)}
                          title="Delete unused zone"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FIELD CREWS CRUD */}
      {tab === 'crews' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>
              <Plus size={16} /> Register Field Crew
            </h2>
            <form className="form-grid" onSubmit={handleCreateCrew}>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="c-code">Crew Code</label>
                  <input id="c-code" required value={cCode} onChange={(e) => setCCode(e.target.value)} placeholder="CRW-ROAD-05" />
                </div>
                <div className="field">
                  <label htmlFor="c-max">Max Active Orders</label>
                  <input id="c-max" type="number" min={1} max={20} required value={cMax} onChange={(e) => setCMax(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="c-name">Crew Name</label>
                <input id="c-name" required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Night Asphalt Response Team" />
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="c-spec">Specialty</label>
                  <select id="c-spec" value={cSpec} onChange={(e) => setCSpec(e.target.value)}>
                    {Object.entries(SPECIALTY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="c-zone">Primary District Zone</label>
                  <select id="c-zone" value={cZone} onChange={(e) => setCZone(e.target.value)}>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>{z.zoneCode} — {z.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary">Create Field Crew</button>
            </form>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>Active Field Crews</h2>
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Field crews">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Crew</th>
                    <th>Load</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {crews.map((c) => (
                    <tr key={c.id}>
                      <th scope="row">
                        <div className="mono-code">{c.crewCode}</div>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {SPECIALTY_LABELS[c.specialty]} · {c.zoneCode}
                        </div>
                      </th>
                      <td data-label="Load">
                        <strong>{c.activeOrders}/{c.maxActiveOrders}</strong>
                      </td>
                      <td data-label="Status">
                        <select
                          aria-label={`Status for ${c.crewCode}`}
                          value={c.status}
                          onChange={(e) => handleCrewStatus(c.id, e.target.value)}
                          style={{ padding: '0.3rem 0.5rem', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="DEPLOYED">DEPLOYED</option>
                          <option value="OFF_DUTY">OFF_DUTY</option>
                        </select>
                      </td>
                      <td data-label="Action">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteCrew(c.id)}
                          title="Delete crew"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: USERS & RBAC */}
      {tab === 'users' && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: '0.85rem' }}>User Accounts &amp; Role-Based Access Roster</h2>
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Users and roles">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name &amp; Email</th>
                  <th>Role</th>
                  <th>Assigned Crew</th>
                  <th>Account Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <th scope="row">
                      <div style={{ fontWeight: 700 }}>{u.fullName}</div>
                      <div className="mono-code" style={{ fontSize: '0.76rem', color: '#64748b' }}>{u.email}</div>
                    </th>
                    <td data-label="Role">
                      <select
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        onChange={(e) => handleUserUpdate(u.id, { role: e.target.value })}
                        style={{ padding: '0.32rem 0.5rem', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      >
                        <option value="CITIZEN">CITIZEN</option>
                        <option value="DISPATCH_OFFICER">DISPATCH_OFFICER</option>
                        <option value="FIELD_TECHNICIAN">FIELD_TECHNICIAN</option>
                        <option value="MUNICIPAL_ADMIN">MUNICIPAL_ADMIN</option>
                      </select>
                    </td>
                    <td data-label="Crew">
                      {u.role === 'FIELD_TECHNICIAN' ? (
                        <select
                          aria-label={`Crew for ${u.email}`}
                          value={u.crewId || ''}
                          onChange={(e) =>
                            handleUserUpdate(u.id, { crewId: e.target.value ? Number(e.target.value) : null })
                          }
                          style={{ padding: '0.32rem 0.5rem', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                        >
                          <option value="">Unassigned</option>
                          {crews.map((c) => (
                            <option key={c.id} value={c.id}>{c.crewCode} — {c.name}</option>
                          ))}
                        </select>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>N/A</span>
                      )}
                    </td>
                    <td data-label="Status">
                      <button
                        type="button"
                        className={`btn btn-sm ${u.isActive ? 'btn-secondary' : 'btn-danger'}`}
                        onClick={() => handleUserUpdate(u.id, { isActive: !u.isActive })}
                      >
                        {u.isActive ? 'Active (Disable)' : 'Inactive (Enable)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
