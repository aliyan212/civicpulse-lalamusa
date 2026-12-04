import { useEffect, useState } from 'react';
import { MapPin, ArrowRight, ShieldCheck, GitMerge, Camera, Activity } from 'lucide-react';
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
      {/* Content-First Split Command Hero */}
      <section className="landing-hero">
        <div className="hero-panel">
          <div>
            <span className="hero-eyebrow">
              <span className="live-dot" aria-hidden="true" />
              Lalamusa, Punjab · Municipal Committee Network
            </span>
            <h1>Municipal Hazard Reporting &amp; Verified Crew Dispatch</h1>
            <p>
              Report potholes, broken streetlights, water main leaks, and drainage hazards across
              Lalamusa with exact map coordinates. Dispatch officers merge duplicates within 250 m,
              field crews attach before/after proof photos, and citizens confirm closure.
            </p>
          </div>

          <div className="hero-actions">
            {user ? (
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('workspace')}>
                Open My Role Workspace <ArrowRight size={16} />
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-primary" onClick={() => onNavigate('login')}>
                  Sign In / Demo Roles <ArrowRight size={16} />
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => onNavigate('login')}>
                  Register as Citizen
                </button>
              </>
            )}
          </div>

          <div className="hero-trust-strip" aria-label="Live Lalamusa metrics">
            <div className="hero-stat-mini">
              <strong>{loading ? '—' : stats.activeHazards ?? 0}</strong>
              <span>Active Hazards</span>
            </div>
            <div className="hero-stat-mini">
              <strong style={{ color: 'var(--emerald-600)' }}>{loading ? '—' : stats.resolvedReports ?? 0}</strong>
              <span>Verified Fixed</span>
            </div>
            <div className="hero-stat-mini">
              <strong style={{ color: 'var(--accent-text)' }}>{loading ? '—' : stats.activeCrews ?? 0}</strong>
              <span>MC Crews Ready</span>
            </div>
          </div>
        </div>

        <div className="hero-map-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', padding: '0.15rem 0.25rem' }}>
            <h2 className="card-title" style={{ fontSize: '0.94rem' }}>
              <MapPin size={16} /> Live Lalamusa Hazard Map
            </h2>
            <span className="muted-text" style={{ fontSize: '0.76rem' }}>
              {zones.length} Zones · Tap any pin for live status
            </span>
          </div>
          <HazardMap pins={summary?.pins || []} zones={zones} size="lg" />
        </div>
      </section>

      {/* Compact KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total City Reports</div>
          <div className="kpi-value">{loading ? '—' : stats.totalReports ?? 0}</div>
          <div className="kpi-sub">Geo-tagged Lalamusa tickets</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Duplicates Merged</div>
          <div className="kpi-value" style={{ color: 'var(--accent-text)' }}>{loading ? '—' : stats.mergedDuplicates ?? 0}</div>
          <div className="kpi-sub">Saved redundant crew trips</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Field Proofs Logged</div>
          <div className="kpi-value" style={{ color: 'var(--emerald-600)' }}>{loading ? '—' : stats.verifiedProofs ?? 0}</div>
          <div className="kpi-sub">Timestamped before/after photos</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Coverage Area</div>
          <div className="kpi-value">{zones.length || 4}</div>
          <div className="kpi-sub">GT Road, Railway, Qasba &amp; Chiraghpura</div>
        </div>
      </div>

      {/* Recent Public Feed */}
      <div className="card" style={{ marginBottom: '1.35rem' }}>
        <div className="card-header">
          <h2 className="card-title">
            <Activity size={17} /> Recent Public Hazard Activity
          </h2>
          <span className="muted-text" style={{ fontSize: '0.78rem' }}>Anonymized Live Feed · Lalamusa</span>
        </div>
        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Recent public hazard reports">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Hazard &amp; District</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={5} style={{ padding: '1.5rem' }}>
                    <div className="skeleton" style={{ height: 20, marginBottom: 10 }} />
                    <div className="skeleton" style={{ height: 20, width: '75%' }} />
                  </td>
                </tr>
              )}
              {(summary?.pins || []).slice(0, 8).map((p) => (
                <tr key={p.id}>
                  <th scope="row">
                    <span className="mono-code">{p.trackingCode}</span>
                  </th>
                  <td data-label="Hazard">
                    <div style={{ fontWeight: 600 }}>{p.title}</div>
                    <div className="muted-text" style={{ fontSize: '0.77rem' }}>
                      {p.zoneName} · {formatDateTime(p.createdAt)}
                    </div>
                  </td>
                  <td data-label="Category">{CATEGORY_LABELS[p.category] || p.category}</td>
                  <td data-label="Severity"><StatusBadge value={p.severity} /></td>
                  <td data-label="Status"><StatusBadge value={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4-Step Operational Lifecycle */}
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '0.95rem' }}>End-to-End CivicPulse Accountability Lifecycle</h2>
        <div className="lifecycle-grid">
          <div className="surface-subtle">
            <MapPin size={20} color="#0891b2" />
            <div style={{ fontWeight: 700, marginTop: 8 }}>1. Citizen Geo-Report</div>
            <div className="muted-text" style={{ fontSize: '0.82rem', marginTop: 3 }}>
              Pin exact hazard coordinates in Lalamusa, choose severity, and attach an optional site photo.
            </div>
          </div>
          <div className="surface-subtle">
            <GitMerge size={20} color="#d97706" />
            <div style={{ fontWeight: 700, marginTop: 8 }}>2. Duplicate Merge &amp; Dispatch</div>
            <div className="muted-text" style={{ fontSize: '0.82rem', marginTop: 3 }}>
              Dispatch officers merge nearby reports within 250 m and route crews by specialty and capacity.
            </div>
          </div>
          <div className="surface-subtle">
            <Camera size={20} color="#3b82f6" />
            <div style={{ fontWeight: 700, marginTop: 8 }}>3. Before/After Proof</div>
            <div className="muted-text" style={{ fontSize: '0.82rem', marginTop: 3 }}>
              Field technicians must upload timestamped BEFORE &amp; AFTER repair photos before completing orders.
            </div>
          </div>
          <div className="surface-subtle">
            <ShieldCheck size={20} color="#10b981" />
            <div style={{ fontWeight: 700, marginTop: 8 }}>4. Citizen Confirmation</div>
            <div className="muted-text" style={{ fontSize: '0.82rem', marginTop: 3 }}>
              Citizens inspect the repair proof to confirm closure or reopen unresolved hazards back to dispatch.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
