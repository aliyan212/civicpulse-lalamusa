import { useState } from 'react';
import { LogIn, UserPlus, AlertTriangle, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_ACCOUNTS = [
  { role: 'Municipal Admin', name: 'Sadia Chaudhry', email: 'admin@civicpulse.pk', pass: 'Admin@123', scope: 'MC Lalamusa Zones, Crews, Users & SLA Analytics' },
  { role: 'Dispatch Officer', name: 'Bilal Gondal', email: 'dispatch@civicpulse.pk', pass: 'Dispatch@123', scope: 'Triage, Merge Kaira Chowk Duplicates & Dispatch Crews' },
  { role: 'Field Technician', name: 'Tariq Mahmood', email: 'tech.roads@civicpulse.pk', pass: 'Tech@123', scope: 'CRW-ROAD-01 · In-Progress Gulberg Road Drain Repair' },
  { role: 'Field Technician', name: 'Usman Warraich', email: 'tech.elec@civicpulse.pk', pass: 'Tech@123', scope: 'CRW-ELEC-02 · Assigned Railway Station Streetlight Order' },
  { role: 'Citizen', name: 'Ayesha Butt', email: 'ayesha@example.pk', pass: 'Citizen@123', scope: 'Has Kaira Chowk PENDING_CONFIRMATION ticket to verify' },
  { role: 'Citizen', name: 'Hamza Cheema', email: 'hamza@example.pk', pass: 'Citizen@123', scope: 'Submitted GT Road duplicate + closed Committee Mohalla report' },
];

export function LoginPage({ onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ fullName, email, password, phone });
      }
      onSuccess?.();
    } catch (err) {
      setError(err.details?.length ? err.details.map((d) => d.message).join(' · ') : err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillAndLogin = async (acc) => {
    setMode('login');
    setEmail(acc.email);
    setPassword(acc.pass);
    setError('');
    setSubmitting(true);
    try {
      await login(acc.email, acc.pass);
      onSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Auth Form Card */}
        <div className="card">
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              <LogIn size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              <UserPlus size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
              Citizen Registration
            </button>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertTriangle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form className="form-grid" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <div className="field">
                  <label htmlFor="auth-name">Full Name</label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Zainab Malik"
                  />
                  <span className="field-error-msg">Enter your full name (at least 2 characters).</span>
                </div>

                <div className="field">
                  <label htmlFor="auth-phone">Phone Number (Optional)</label>
                  <input
                    id="auth-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92-300-1234567"
                  />
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address</label>
              <span className="field-hint">Format: name@example.pk</span>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.pk"
              />
              <span className="field-error-msg">Enter a valid email address.</span>
            </div>

            <div className="field">
              <label htmlFor="auth-pass">Password</label>
              {mode === 'register' && (
                <span className="field-hint">Minimum 8 characters (stored securely with bcrypt)</span>
              )}
              <input
                id="auth-pass"
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <span className="field-error-msg">
                {mode === 'register' ? 'Password must be at least 8 characters.' : 'Password is required.'}
              </span>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '0.35rem' }}>
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign In to CivicPulse'
                  : 'Create Citizen Account'}
            </button>
          </form>
        </div>

        {/* Pre-Populated Demo Credentials Helper (Matches Appendix A 1-to-1) */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <KeyRound size={17} /> Evaluator Quick-Login (Lalamusa Pre-Seeded Roles)
            </h2>
          </div>
          <p className="muted-text" style={{ margin: '0 0 0.9rem', fontSize: '0.86rem' }}>
            Matches <strong>Appendix A</strong> of the Project Report. Click any Municipal Committee Lalamusa or Citizen account below to sign in with a live bcrypt-verified JWT session:
          </p>

          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <div key={acc.email} className="demo-account-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong className="heading-text" style={{ fontSize: '0.88rem' }}>{acc.role}</strong>
                    <span className="muted-text" style={{ fontSize: '0.8rem' }}>· {acc.name}</span>
                  </div>
                  <div className="mono-code accent-text" style={{ fontSize: '0.76rem' }}>
                    {acc.email} / {acc.pass}
                  </div>
                  <div className="muted-text" style={{ fontSize: '0.75rem' }}>{acc.scope}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-navy btn-sm"
                  disabled={submitting}
                  onClick={() => quickFillAndLogin(acc)}
                >
                  Sign In
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
