import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { CitizenDashboard } from './pages/CitizenDashboard.jsx';
import { DispatchDashboard } from './pages/DispatchDashboard.jsx';
import { FieldDashboard } from './pages/FieldDashboard.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';

function AppShell() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState('landing');

  useEffect(() => {
    if (!loading && user && page === 'login') {
      setPage('workspace');
    }
    if (!loading && !user && (page === 'workspace' || page === 'dispatch')) {
      setPage('landing');
    }
  }, [user, loading, page]);

  if (loading) {
    return (
      <div className="page-shell" style={{ textAlign: 'center', paddingTop: '5rem', color: '#64748b' }}>
        Initializing CivicPulse session...
      </div>
    );
  }

  const renderPage = () => {
    if (page === 'landing') return <LandingPage onNavigate={setPage} />;
    if (page === 'login') return <LoginPage onSuccess={() => setPage('workspace')} />;

    if (!user) return <LoginPage onSuccess={() => setPage('workspace')} />;

    if (page === 'dispatch' && ['DISPATCH_OFFICER', 'MUNICIPAL_ADMIN'].includes(user.role)) {
      return <DispatchDashboard />;
    }

    switch (user.role) {
      case 'CITIZEN':
        return <CitizenDashboard />;
      case 'DISPATCH_OFFICER':
        return <DispatchDashboard />;
      case 'FIELD_TECHNICIAN':
        return <FieldDashboard />;
      case 'MUNICIPAL_ADMIN':
        return <AdminDashboard />;
      default:
        return <LandingPage onNavigate={setPage} />;
    }
  };

  return (
    <>
      <Navbar activePage={page} onNavigate={setPage} />
      <main>{renderPage()}</main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <span><strong>CivicPulse</strong> · Lalamusa Municipal Utility &amp; Road Hazard Dispatch Tracker</span>
          <span>Tehsil Municipal Administration (TMA) Lalamusa · District Gujrat, Punjab</span>
        </div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
