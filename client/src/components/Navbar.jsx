import { MapPin, Shield, Radio, Wrench, UserCheck, LogOut, LogIn, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_LABELS } from './StatusBadge.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';

export function Navbar({ activePage, onNavigate }) {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    onNavigate('landing');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button type="button" className="brand" onClick={() => onNavigate(user ? 'workspace' : 'landing')}>
          <span className="brand-mark" aria-hidden="true">
            <MapPin size={20} />
          </span>
          <span>
            <span className="brand-title">CivicPulse</span>
            <span className="brand-sub">Lalamusa Municipal Dispatch</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary Navigation">
          <button
            type="button"
            className={`nav-btn ${activePage === 'landing' ? 'active' : ''}`}
            onClick={() => onNavigate('landing')}
          >
            <Home size={15} />
            Lalamusa Map
          </button>

          {user && (
            <button
              type="button"
              className={`nav-btn ${activePage === 'workspace' ? 'active' : ''}`}
              onClick={() => onNavigate('workspace')}
            >
              {user.role === 'CITIZEN' && <UserCheck size={15} />}
              {user.role === 'DISPATCH_OFFICER' && <Radio size={15} />}
              {user.role === 'FIELD_TECHNICIAN' && <Wrench size={15} />}
              {user.role === 'MUNICIPAL_ADMIN' && <Shield size={15} />}
              {user.role === 'CITIZEN' && 'Citizen Portal'}
              {user.role === 'DISPATCH_OFFICER' && 'Dispatch Console'}
              {user.role === 'FIELD_TECHNICIAN' && 'Field Crew Orders'}
              {user.role === 'MUNICIPAL_ADMIN' && 'Admin Console'}
            </button>
          )}

          {user?.role === 'MUNICIPAL_ADMIN' && (
            <button
              type="button"
              className={`nav-btn ${activePage === 'dispatch' ? 'active' : ''}`}
              onClick={() => onNavigate('dispatch')}
            >
              <Radio size={15} />
              Dispatch Queue
            </button>
          )}

          <ThemeToggle />

          {!user ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('login')}
            >
              <LogIn size={15} />
              Sign In / Register
            </button>
          ) : (
            <div className="nav-user">
              <div style={{ textAlign: 'right', lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{user.fullName}</div>
                <span className="role-chip">{ROLE_LABELS[user.role] || user.role}</span>
              </div>
              <button type="button" className="nav-btn" onClick={handleLogout} title="Sign Out">
                <LogOut size={15} />
                Sign Out
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
