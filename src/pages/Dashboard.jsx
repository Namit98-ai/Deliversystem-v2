import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

function StatCard({ icon, label, value, color }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 16, padding: '24px',
      borderLeft: `4px solid ${color}`
    }}>
      <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
      <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 4 }}>{label}</div>
      <div style={{ color: '#fff', fontSize: 28, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const { profile, isSuperAdmin, isAdmin, isTrackon } = useAuth();
  const [stats, setStats] = useState({});
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    loadStats();
    loadRecentOrders();
  }, [profile]);

  async function loadStats() {
    if (!profile) return;

    if (profile.role === 'delivery_boy') {
      const { count: assigned } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('assigned_to', profile.id).eq('status', 'assigned');
      const { count: delivered } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('assigned_to', profile.id).eq('status', 'delivered');
      const { count: inProgress } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('assigned_to', profile.id).eq('status', 'out_for_delivery');
      setStats({ assigned: assigned || 0, delivered: delivered || 0, inProgress: inProgress || 0 });
    } else {
      const { count: total } = await supabase.from('orders').select('*', { count: 'exact', head: true });
      const { count: pending } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending');
      const { count: delivered } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'delivered');
      const { count: outForDelivery } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'out_for_delivery');
      const { data: kgData } = await supabase.from('orders').select('kg');
      const totalKg = (kgData || []).reduce((sum, o) => sum + (parseFloat(o.kg) || 0), 0);
      const totalRevenue = totalKg * 26;
      setStats({ total: total || 0, pending: pending || 0, delivered: delivered || 0, outForDelivery: outForDelivery || 0, totalRevenue });
    }
  }

  async function loadRecentOrders() {
    if (!profile) return;
    let query = supabase.from('orders')
      .select('id, tracking_number, customer_name, address, status, kg, total_price, send_date, created_at')
      .order('created_at', { ascending: false })
      .limit(8);
    if (profile.role === 'delivery_boy') {
      query = query.eq('assigned_to', profile.id);
    }
    const { data } = await query;
    setRecentOrders(data || []);
  }

  const statusColor = {
    pending: '#f59e0b',
    assigned: '#3b82f6',
    out_for_delivery: '#8b5cf6',
    delivered: '#10b981',
    failed: '#ef4444',
  };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <h2 style={{ color: '#fff', fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
        Welcome back, {profile?.full_name?.split(' ')[0]} 👋
      </h2>
      <p style={{ color: '#64748b', marginBottom: 28 }}>
        {new Date().toLocaleDateString('en-NP', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
      </p>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
        {profile?.role === 'delivery_boy' ? (
          <>
            <StatCard icon="📬" label="Assigned to me" value={stats.assigned || 0} color="#3b82f6" />
            <StatCard icon="🚚" label="In Progress" value={stats.inProgress || 0} color="#8b5cf6" />
            <StatCard icon="✅" label="Delivered" value={stats.delivered || 0} color="#10b981" />
          </>
        ) : (
          <>
            <StatCard icon="📦" label="Total Orders" value={stats.total || 0} color="#f97316" />
            <StatCard icon="⏳" label="Pending" value={stats.pending || 0} color="#f59e0b" />
            <StatCard icon="🚚" label="Out for Delivery" value={stats.outForDelivery || 0} color="#8b5cf6" />
            <StatCard icon="✅" label="Delivered" value={stats.delivered || 0} color="#10b981" />
            {isAdmin && <StatCard icon="💰" label="Total Revenue" value={`Rs ${(stats.totalRevenue || 0).toFixed(0)}`} color="#f97316" />}
          </>
        )}
      </div>

      {/* Recent Orders */}
      <div style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, overflow: 'hidden'
      }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h3 style={{ color: '#fff', fontSize: 16, fontWeight: 600, margin: 0 }}>Recent Orders</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                {['Tracking #', 'Customer', 'Address', 'Status', 'KG', 'Price', 'Date'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', color: '#64748b', fontSize: 12, fontWeight: 600, textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentOrders.map(order => (
                <tr key={order.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '12px 16px', color: '#f97316', fontSize: 13, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{order.tracking_number || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: 13 }}>{order.customer_name}</td>
                  <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: 13, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.address}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      background: `${statusColor[order.status]}20`,
                      color: statusColor[order.status],
                      borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600
                    }}>{order.status?.replace('_', ' ').toUpperCase()}</span>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: 13 }}>{order.kg || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#10b981', fontSize: 13 }}>Rs {order.total_price || '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#64748b', fontSize: 12 }}>{order.send_date || new Date(order.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No orders yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
