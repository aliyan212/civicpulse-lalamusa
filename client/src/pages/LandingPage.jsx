import { useEffect, useState } from 'react';
import { MapPin, ArrowRight, ShieldCheck, GitMerge, Camera, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { HazardMap } from '../components/HazardMap.jsx';
import { StatusBadge, CATEGORY_LABELS, formatDateTime } from '../components/StatusBadge.jsx';

export function LandingPage({ onNavigate }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiRequest('/api/incidents/public-summary'), apiRequest('/api/zones')])
      .then(([s, z]) => {
        setSummary(s);
        setZones(z.zones || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = summary?.stats || {};

  return (
    <div className="page-shell">
      <section className="hero-banner">
        <span className="hero-eyebrow">
          <MapPin size={14} /> Lalamusa, Punjab · Municipal Utility &amp; Road Dispatch
        </span>
        <h1>Geo-Tagged Hazard Reporting, Intelligent Dispatch &amp; Verified Field Proof</h1>
        <p>
          CivicPulse connects Lalamusa residents, municipal dispatch officers, TMA field repair crews, and city administrators
          on one transparent platform — eliminating duplicate crew dispatches along GT Road and city mohallas while requiring
          timestamped before-and-after repair proof before every ticket closes.
        </p>
        <div className="hero-actions">
          {user ? (
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('workspace')}>
              Open My Role Workspace <ArrowRight size={16} />
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('login')}>
                Sign In / Try Demo Roles <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate('login')}
              >
                Register as Citizen
              </button>
            </>
          )}
        </div>
      </section>

      {/* Public Live KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total City Reports</div>
          <div className="kpi-value">{loading ? '—' : stats.totalReports ?? 0}</div>
          <div className="kpi-sub">Geo-verified municipal tickets</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Hazards</div>
          <div className="kpi-value" style={{ color: '#c2410c' }}>{loading ? '—' : stats.activeHazards ?? 0}</div>
          <div className="kpi-sub">Queued, dispatched, or in repair</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Resolved / Verified</div>
          <div className="kpi-value" style={{ color: '#059669' }}>{loading ? '—' : stats.resolvedReports ?? 0}</div>
          <div className="kpi-sub">Backed by field proof photos</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Duplicates Merged</div>
          <div className="kpi-value" style={{ color: '#0d7490' }}>{loading ? '—' : stats.mergedDuplicates ?? 0}</div>
          <div className="kpi-sub">Prevented redundant crew trips</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Field Crews</div>
          <div className="kpi-value">{loading ? '—' : stats.activeCrews ?? 0}</div>
          <div className="kpi-sub">{stats.verifiedProofs ?? 0} proof photos logged</div>
        </div>
      </div>

      {/* Live Map + Recent Public Activity */}
      <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <MapPin size={17} /> Live Lalamusa Hazard Map
            </h2>
            <span className="muted-text" style={{ fontSize: '0.78rem' }}>
              {zones.length} District Zones · Click pins for status
            </span>
          </div>
          <HazardMap pins={summary?.pins || []} zones={zones} height={360} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Public Hazard Activity</h2>
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Anonymized Live Feed</span>
          </div>
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Recent public hazard reports">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Hazard</th>
                  <th>Category</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(summary?.pins || []).slice(0, 8).map((p) => (
                  <tr key={p.id}>
                    <th scope="row">
                      <span className="mono-code">{p.trackingCode}</span>
                    </th>
                    <td data-label="Hazard">
                      <div style={{ fontWeight: 600 }}>{p.title}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        {p.zoneName} · {formatDateTime(p.createdAt)}
                      </div>
                    </td>
                    <td data-label="Category">{CATEGORY_LABELS[p.category] || p.category}</td>
                    <td data-label="Status">
                      <StatusBadge value={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 4-Step Operational Lifecycle Strip */}
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>End-to-End CivicPulse Accountability Lifecycle</h2>
        <div className="kpi-grid" style={{ marginBottom: 0 }}>
          <div className="surface-subtle">
            <MapPin size={20} color="#0891b2" />
            <div style={{ fontWeight: 700, marginTop: 6 }}>1. Citizen Geo-Report</div>
            <div className="muted-text" style={{ fontSize: '0.82rem' }}>
              Pin exact hazard coordinates in Lalamusa, select category/severity, and attach initial site photo.
            </div>
          </div>
          <div className="surface-subtle">
            <GitMerge size={20} color="#d97706" />
            <div style={{ fontWeight: 700, marginTop: 6 }}>2. Duplicate Merge &amp; Dispatch</div>
            <div className="muted-text" style={{ fontSize: '0.82rem' }}>
              Dispatchers consolidate reports within 250m and route available TMA crews by specialty &amp; capacity.
            </div>
          </div>
          <div className="surface-subtle">
            <Camera size={20} color="#3b82f6" />
            <div style={{ fontWeight: 700, marginTop: 6 }}>3. Before/After Proof</div>
            <div className="muted-text" style={{ fontSize: '0.82rem' }}>
              Field technicians upload timestamped BEFORE &amp; AFTER repair photos before completing orders.
            </div>
          </div>
          <div className="surface-subtle">
            <ShieldCheck size={20} color="#10b981" />
            <div style={{ fontWeight: 700, marginTop: 6 }}>4. Citizen Confirmation</div>
            <div className="muted-text" style={{ fontSize: '0.82rem' }}>
              Reporters review proof photos to confirm closure or reopen disputed work back to dispatch.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
