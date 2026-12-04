import { useRef } from 'react';
import {
  MapPin,
  Shield,
  Radio,
  Wrench,
  UserCheck,
  LogOut,
  LogIn,
  Home,
  Menu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_LABELS } from './StatusBadge.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';
}

export function Navbar({ activePage, onNavigate }) {
  const { user, logout } = useAuth();
  const popoverRef = useRef(null);

  const navigateAndClose = (target) => {
    onNavigate(target);
    try {
      popoverRef.current?.hidePopover?.();
    } catch {}
  };

  const handleLogout = () => {
    logout();
    navigateAndClose('landing');
  };

  const workspaceLabel =
    user?.role === 'CITIZEN'
      ? 'Citizen Portal'
      : user?.role === 'DISPATCH_OFFICER'
        ? 'Dispatch Console'
        : user?.role === 'FIELD_TECHNICIAN'
          ? 'Field Orders'
          : 'Admin Console';

  const WorkspaceIcon =
    user?.role === 'CITIZEN'
      ? UserCheck
      : user?.role === 'DISPATCH_OFFICER'
        ? Radio
        : user?.role === 'FIELD_TECHNICIAN'
          ? Wrench
          : Shield;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button type="button" className="brand" onClick={() => navigateAndClose(user ? 'workspace' : 'landing')}>
          <span className="brand-mark" aria-hidden="true">
            <MapPin size={19} />
          </span>
          <span>
            <span className="brand-title">CivicPulse</span>
            <span className="brand-sub">Lalamusa Municipal Dispatch</span>
          </span>
        </button>

        {/* Desktop Inline Navigation */}
        <nav className="nav-desktop" aria-label="Primary Navigation">
          <button
            type="button"
            className="nav-btn"
            aria-current={activePage === 'landing' ? 'page' : undefined}
            onClick={() => navigateAndClose('landing')}
          >
            <Home size={15} aria-hidden="true" />
            Lalamusa Map
          </button>

          {user && (
            <button
              type="button"
              className="nav-btn"
              aria-current={activePage === 'workspace' ? 'page' : undefined}
              onClick={() => navigateAndClose('workspace')}
            >
              <WorkspaceIcon size={15} aria-hidden="true" />
              {workspaceLabel}
            </button>
          )}

          {user?.role === 'MUNICIPAL_ADMIN' && (
            <button
              type="button"
              className="nav-btn"
              aria-current={activePage === 'dispatch' ? 'page' : undefined}
              onClick={() => navigateAndClose('dispatch')}
            >
              <Radio size={15} aria-hidden="true" />
              Dispatch Queue
            </button>
          )}

          <ThemeToggle />

          {!user ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => navigateAndClose('login')}
            >
              <LogIn size={15} aria-hidden="true" />
              Sign In
            </button>
          ) : (
            <div className="nav-user">
              <span className="user-avatar" aria-hidden="true">
                {getInitials(user.fullName)}
              </span>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: '0.83rem', fontWeight: 700 }}>{user.fullName}</div>
                <span className="role-chip">{ROLE_LABELS[user.role] || user.role}</span>
              </div>
              <button type="button" className="nav-btn" onClick={handleLogout} title="Sign Out">
                <LogOut size={15} aria-hidden="true" />
                Sign Out
              </button>
            </div>
          )}
        </nav>

        {/* Mobile Compact Actions + Native Popover Menu */}
        <div className="nav-mobile-actions">
          <ThemeToggle />
          <button
            type="button"
            className="nav-btn theme-toggle-btn"
            aria-controls="mobile-nav-popover"
            aria-label="Open navigation menu"
            {...{ popovertarget: 'mobile-nav-popover', popovertargetaction: 'toggle' }}
          >
            <Menu size={18} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>

        <nav
          ref={popoverRef}
          id="mobile-nav-popover"
          className="mobile-menu-popover"
          aria-label="Mobile Navigation"
          {...{ popover: 'auto' }}
        >
          <div className="mobile-menu-stack">
            {user && (
              <div className="mobile-user-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span
                    className="user-avatar"
                    style={{ background: 'var(--teal-600)', color: '#fff', border: 'none' }}
                    aria-hidden="true"
                  >
                    {getInitials(user.fullName)}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{user.fullName}</div>
                    <div className="muted-text" style={{ fontSize: '0.76rem' }}>
                      {ROLE_LABELS[user.role] || user.role}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              className="mobile-menu-item"
              aria-current={activePage === 'landing' ? 'page' : undefined}
              onClick={() => navigateAndClose('landing')}
            >
              <Home size={17} aria-hidden="true" />
              Lalamusa Live Map
            </button>

            {user && (
              <button
                type="button"
                className="mobile-menu-item"
                aria-current={activePage === 'workspace' ? 'page' : undefined}
                onClick={() => navigateAndClose('workspace')}
              >
                <WorkspaceIcon size={17} aria-hidden="true" />
                {workspaceLabel}
              </button>
            )}

            {user?.role === 'MUNICIPAL_ADMIN' && (
              <button
                type="button"
                className="mobile-menu-item"
                aria-current={activePage === 'dispatch' ? 'page' : undefined}
                onClick={() => navigateAndClose('dispatch')}
              >
                <Radio size={17} aria-hidden="true" />
                Dispatch Queue
              </button>
            )}

            <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '0.25rem', paddingTop: '0.55rem' }}>
              {!user ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => navigateAndClose('login')}
                >
                  <LogIn size={16} aria-hidden="true" />
                  Sign In / Register
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={handleLogout}
                >
                  <LogOut size={16} aria-hidden="true" />
                  Sign Out
                </button>
              )}
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
