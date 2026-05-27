import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import MyDeliveries from './pages/MyDeliveries';
import Parties from './pages/Parties';
import Staff from './pages/Staff';
import Reports from './pages/Reports';
import ExcelImport from './pages/ExcelImport';
import SuperAdmin from './pages/SuperAdmin';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#0f172a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#64748b',
        fontFamily: "'DM Sans', sans-serif",
        fontSize: 16
      }}>
        Loading...
      </div>
    );
  }

  if (!user || !profile) return <Login />;

  const pages = {
    'dashboard': <Dashboard />,
    'orders': <Orders />,
    'my-deliveries': <MyDeliveries />,
    'parties': <Parties />,
    'staff': <Staff />,
    'reports': <Reports />,
    'excel-import': <ExcelImport />,
    'super-admin': <SuperAdmin />,
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <main style={{
        marginLeft: 240,
        flex: 1,
        padding: '32px 36px',
        minHeight: '100vh',
        fontFamily: "'DM Sans', sans-serif"
      }}>
        {pages[activePage] || <Dashboard />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
