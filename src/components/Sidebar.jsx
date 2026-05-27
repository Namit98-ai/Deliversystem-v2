import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { icon: '🏠', label: 'Dashboard', path: 'dashboard', roles: ['super_admin','admin','trackon_courier','delivery_boy'] },
  { icon: '📋', label: 'Orders', path: 'orders', roles: ['super_admin','admin','trackon_courier'] },
  { icon: '🚚', label: 'My Deliveries', path: 'my-deliveries', roles: ['delivery_boy'] },
  { icon: '🏢', label: 'Parties', path: 'parties', roles: ['super_admin','admin'] },
  { icon: '👥', label: 'Staff', path: 'staff', roles: ['super_admin','admin','trackon_courier'] },
  { icon: '📊', label: 'Reports', path: 'reports', roles: ['super_admin','admin'] },
  { icon: '📥', label: 'Excel Import', path: 'excel-import', roles: ['super_admin','admin'] },
  { icon: '⚙️', label: 'Super Admin', path: 'super-admin', roles: ['super_admin'] },
];

export default function Sidebar({ activePage, setActivePage }) {
  const { profile, logout } = useAuth();

  const roleLabel = {
    super_admin: '🔴 Super Admin',
    admin: '🟠 Admin',
    trackon_courier: '🔵 Trackon Courier',
    delivery_boy: '🟢 Delivery Boy',
  }[profile?.role] || profile?.role;

  const visibleItems = navItems.filter(item => item.roles.includes(profile?.role));

  return (
    <div style={{
      width: 240,
      minHeight: '100vh',
      background: '#0f172a',
      borderRight: '1px solid rgba(255,255,255,0.06)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
      fontFamily: "'DM Sans', sans-serif",
      position: 'fixed',
      left: 0, top: 0, bottom: 0,
      zIndex: 100
    }}>
      {/* Logo */}
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36,
            background: 'linear-gradient(135deg, #f97316, #ef4444)',
            borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18
          }}>📦</div>
          <div>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>DeliverNP</div>
            <div style={{ color: '#64748b', fontSize: 11 }}>{roleLabel}</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px' }}>
        {visibleItems.map(item => (
          <button
            key={item.path}
            onClick={() => setActivePage(item.path)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              width: '100%', padding: '10px 12px',
              background: activePage === item.path ? 'rgba(249,115,22,0.15)' : 'transparent',
              border: 'none',
              borderRadius: 8,
              color: activePage === item.path ? '#f97316' : '#94a3b8',
              fontSize: 14, fontWeight: activePage === item.path ? 600 : 400,
              cursor: 'pointer', textAlign: 'left',
              marginBottom: 2, transition: 'all 0.15s'
            }}
          >
            <span style={{ fontSize: 16 }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Profile + Logout */}
      <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ color: '#fff', fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{profile?.full_name}</div>
        <div style={{ color: '#64748b', fontSize: 12, marginBottom: 12 }}>{profile?.phone}</div>
        <button
          onClick={logout}
          style={{
            width: '100%', padding: '8px',
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 8, color: '#f87171',
            fontSize: 13, cursor: 'pointer'
          }}
        >Sign Out</button>
      </div>
    </div>
  );
}
