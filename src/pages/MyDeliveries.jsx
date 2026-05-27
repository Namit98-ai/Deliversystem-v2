import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const statusColor = { pending:'#f59e0b', assigned:'#3b82f6', out_for_delivery:'#8b5cf6', delivered:'#10b981', failed:'#ef4444' };

export default function MyDeliveries() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('assigned');

  useEffect(() => { loadOrders(); }, [profile]);

  async function loadOrders() {
    if (!profile) return;
    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('assigned_to', profile.id)
      .order('assign_date', { ascending: false });
    setOrders(data || []);
  }

  async function updateStatus(id, status) {
    await supabase.from('orders').update({ status }).eq('id', id);
    loadOrders();
  }

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, marginBottom: 6 }}>My Deliveries</h2>
      <p style={{ color: '#64748b', fontSize: 13, marginBottom: 20 }}>Orders assigned to you</p>

      {/* Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['assigned', 'out_for_delivery', 'delivered', 'all'].map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
            background: filter === s ? (statusColor[s] || '#f97316') + '33' : 'rgba(255,255,255,0.06)',
            border: `1px solid ${filter === s ? (statusColor[s] || '#f97316') + '66' : 'transparent'}`,
            color: filter === s ? (statusColor[s] || '#f97316') : '#94a3b8', cursor: 'pointer'
          }}>{s === 'all' ? 'All' : s.replace(/_/g, ' ').toUpperCase()}</button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {filtered.map(order => (
          <div key={order.id} style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 16, padding: 20,
            borderLeft: `4px solid ${statusColor[order.status]}`
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <div style={{ color: '#f97316', fontFamily: 'monospace', fontSize: 13, marginBottom: 4 }}>{order.tracking_number}</div>
                <div style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 17 }}>{order.customer_name}</div>
              </div>
              <span style={{
                background: `${statusColor[order.status]}22`,
                color: statusColor[order.status],
                borderRadius: 8, padding: '4px 10px', fontSize: 12, fontWeight: 700
              }}>{order.status?.replace(/_/g, ' ').toUpperCase()}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div>
                <div style={{ color: '#475569', fontSize: 11, marginBottom: 2 }}>📍 ADDRESS</div>
                <div style={{ color: '#e2e8f0', fontSize: 14 }}>{order.address}</div>
              </div>
              <div>
                <div style={{ color: '#475569', fontSize: 11, marginBottom: 2 }}>📞 PHONE</div>
                <a href={`tel:${order.customer_phone}`} style={{ color: '#3b82f6', fontSize: 14, textDecoration: 'none', fontWeight: 600 }}>
                  {order.customer_phone || 'No phone'}
                </a>
              </div>
              <div>
                <div style={{ color: '#475569', fontSize: 11, marginBottom: 2 }}>📦 PACKAGE</div>
                <div style={{ color: '#94a3b8', fontSize: 13 }}>{order.kg}kg · {order.total_pc}pc · {order.ctn}ctn</div>
              </div>
              {order.notes && (
                <div>
                  <div style={{ color: '#475569', fontSize: 11, marginBottom: 2 }}>📝 NOTES</div>
                  <div style={{ color: '#94a3b8', fontSize: 13 }}>{order.notes}</div>
                </div>
              )}
            </div>

            {/* Date stamps */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 14, flexWrap: 'wrap' }}>
              {[
                ['Send', order.send_date],
                ['Assigned', order.assign_date ? new Date(order.assign_date).toLocaleDateString() : null],
                ['Started', order.start_delivery_date ? new Date(order.start_delivery_date).toLocaleDateString() : null],
                ['Delivered', order.end_date ? new Date(order.end_date).toLocaleDateString() : null],
              ].map(([label, val]) => val ? (
                <div key={label} style={{ fontSize: 11 }}>
                  <span style={{ color: '#475569' }}>{label}: </span>
                  <span style={{ color: '#94a3b8' }}>{val}</span>
                </div>
              ) : null)}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 10 }}>
              {order.status === 'assigned' && (
                <button
                  onClick={() => updateStatus(order.id, 'out_for_delivery')}
                  style={{ padding: '9px 18px', background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.4)', borderRadius: 9, color: '#a78bfa', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
                >🚚 Start Delivery</button>
              )}
              {order.status === 'out_for_delivery' && (
                <>
                  <button
                    onClick={() => updateStatus(order.id, 'delivered')}
                    style={{ padding: '9px 18px', background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)', borderRadius: 9, color: '#34d399', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
                  >✅ Mark Delivered</button>
                  <button
                    onClick={() => updateStatus(order.id, 'failed')}
                    style={{ padding: '9px 18px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 9, color: '#f87171', fontSize: 13, cursor: 'pointer' }}
                  >❌ Failed</button>
                </>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>No deliveries in this category</div>
        )}
      </div>
    </div>
  );
}
