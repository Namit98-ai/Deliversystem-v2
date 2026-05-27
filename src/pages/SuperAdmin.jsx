import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function SuperAdmin() {
  const { profile } = useAuth();
  const [systemStats, setSystemStats] = useState({});
  const [users, setUsers] = useState([]);
  const [imports, setImports] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    const [
      { count: totalOrders },
      { count: totalUsers },
      { count: totalParties },
      { data: ordersData },
      { data: usersData },
      { data: importsData },
    ] = await Promise.all([
      supabase.from('orders').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('parties').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('kg, status, total_price'),
      supabase.from('profiles').select('*').order('created_at'),
      supabase.from('excel_imports').select('*, imported_by_profile:imported_by(full_name)').order('created_at', { ascending: false }).limit(20),
    ]);

    const totalKg = (ordersData || []).reduce((s, o) => s + (parseFloat(o.kg) || 0), 0);
    const delivered = (ordersData || []).filter(o => o.status === 'delivered').length;

    setSystemStats({
      totalOrders: totalOrders || 0,
      totalUsers: totalUsers || 0,
      totalParties: totalParties || 0,
      totalKg: totalKg.toFixed(2),
      totalRevenue: (totalKg * 26).toFixed(0),
      delivered,
    });
    setUsers(usersData || []);
    setImports(importsData || []);
  }

  async function deleteUser(id) {
    if (!confirm('Delete this user? This cannot be undone.')) return;
    await supabase.from('profiles').delete().eq('id', id);
    loadAll();
  }

  async function updateRole(id, role) {
    await supabase.from('profiles').update({ role }).eq('id', id);
    loadAll();
  }

  const roleColors = { super_admin: '#ef4444', admin: '#f97316', trackon_courier: '#3b82f6', delivery_boy: '#10b981' };
  const tabs = ['overview', 'users', 'import_logs'];

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(249,115,22,0.1))',
        border: '1px solid rgba(239,68,68,0.2)',
        borderRadius: 16, padding: '20px 24px', marginBottom: 28
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 14,
            background: 'linear-gradient(135deg, #ef4444, #f97316)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24
          }}>👑</div>
          <div>
            <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: 0 }}>Super Admin Control Panel</h2>
            <p style={{ color: '#94a3b8', fontSize: 13, margin: '4px 0 0' }}>Full system access · {profile?.full_name} · {profile?.id}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 4, width: 'fit-content' }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding: '8px 18px', borderRadius: 7, border: 'none',
            background: activeTab === t ? 'rgba(249,115,22,0.2)' : 'transparent',
            color: activeTab === t ? '#f97316' : '#64748b',
            fontSize: 13, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize'
          }}>{t.replace('_', ' ')}</button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          {[
            { icon: '📦', label: 'Total Orders', value: systemStats.totalOrders, color: '#f97316' },
            { icon: '👥', label: 'Total Users', value: systemStats.totalUsers, color: '#3b82f6' },
            { icon: '🏢', label: 'Total Parties', value: systemStats.totalParties, color: '#8b5cf6' },
            { icon: '✅', label: 'Delivered', value: systemStats.delivered, color: '#10b981' },
            { icon: '⚖️', label: 'Total KG', value: systemStats.totalKg, color: '#f59e0b' },
            { icon: '💰', label: 'Total Revenue', value: `Rs ${systemStats.totalRevenue}`, color: '#10b981' },
          ].map(({ icon, label, value, color }) => (
            <div key={label} style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 14, padding: 22,
              borderLeft: `4px solid ${color}`
            }}>
              <div style={{ fontSize: 26, marginBottom: 8 }}>{icon}</div>
              <div style={{ color: '#64748b', fontSize: 12 }}>{label}</div>
              <div style={{ color: '#fff', fontSize: 26, fontWeight: 700 }}>{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                {['Name', 'Phone', 'Role', 'Zone', 'Created', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '13px 16px', color: '#64748b', fontSize: 12, fontWeight: 600, textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '12px 16px', color: '#e2e8f0', fontWeight: 600 }}>{u.full_name}</td>
                  <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: 13 }}>{u.phone || '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <select
                      value={u.role}
                      onChange={e => updateRole(u.id, e.target.value)}
                      disabled={u.id === profile?.id}
                      style={{
                        background: `${roleColors[u.role] || '#64748b'}22`,
                        border: `1px solid ${roleColors[u.role] || '#64748b'}44`,
                        borderRadius: 6, color: roleColors[u.role] || '#64748b',
                        padding: '4px 8px', fontSize: 12, cursor: 'pointer'
                      }}
                    >
                      {['super_admin','admin','trackon_courier','delivery_boy'].map(r => (
                        <option key={r} value={r} style={{ background: '#1e293b', color: '#e2e8f0' }}>{r.replace(/_/g,' ')}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#64748b', fontSize: 13 }}>{u.zone || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#475569', fontSize: 12 }}>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {u.id !== profile?.id && (
                      <button onClick={() => deleteUser(u.id)} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, color: '#f87171', padding: '5px 10px', fontSize: 12, cursor: 'pointer' }}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Import Logs Tab */}
      {activeTab === 'import_logs' && (
        <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                {['File', 'Imported By', 'Rows', 'Date'].map(h => (
                  <th key={h} style={{ padding: '13px 16px', color: '#64748b', fontSize: 12, fontWeight: 600, textAlign: 'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {imports.map(imp => (
                <tr key={imp.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '12px 16px', color: '#e2e8f0' }}>{imp.filename || 'import.xlsx'}</td>
                  <td style={{ padding: '12px 16px', color: '#94a3b8' }}>{imp.imported_by_profile?.full_name || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#10b981', fontWeight: 600 }}>{imp.rows_imported}</td>
                  <td style={{ padding: '12px 16px', color: '#475569', fontSize: 12 }}>{new Date(imp.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {imports.length === 0 && (
                <tr><td colSpan={4} style={{ padding: 32, textAlign: 'center', color: '#475569' }}>No imports yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
