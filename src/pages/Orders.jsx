import { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const STATUS_OPTIONS = ['pending','assigned','out_for_delivery','delivered','failed'];
const statusColor = { pending:'#f59e0b', assigned:'#3b82f6', out_for_delivery:'#8b5cf6', delivered:'#10b981', failed:'#ef4444' };

export default function Orders() {
  const { profile, isAdmin, isTrackon, isSuperAdmin } = useAuth();
  const [orders, setOrders] = useState([]);
  const [parties, setParties] = useState([]);
  const [deliveryBoys, setDeliveryBoys] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const emptyForm = { customer_name:'', customer_phone:'', address:'', items:'', notes:'', send_date:'', kg:'', total_pc:'', ctn:'', party_id:'' };
  const [form, setForm] = useState(emptyForm);
  const [partySuggestions, setPartySuggestions] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    const [ordersRes, partiesRes, boysRes] = await Promise.all([
      supabase.from('orders').select('*, assigned_by_profile:assigned_by(full_name), assigned_profile:assigned_to(full_name,phone)').order('created_at', { ascending: false }),
      supabase.from('parties').select('*').order('name'),
      supabase.from('profiles').select('id,full_name,phone,zone').in('role', ['delivery_boy','trackon_courier'])
    ]);
    setOrders(ordersRes.data || []);
    setParties(partiesRes.data || []);
    setDeliveryBoys(boysRes.data || []);
  }

  function handlePartySearch(val) {
    setForm(f => ({ ...f, customer_name: val, party_id: '' }));
    if (val.length < 2) { setPartySuggestions([]); return; }
    const matches = parties.filter(p => p.name.toLowerCase().includes(val.toLowerCase()));
    setPartySuggestions(matches);
  }

  function selectParty(party) {
    setForm(f => ({ ...f, customer_name: party.name, address: party.address, customer_phone: party.phone, party_id: party.id }));
    setPartySuggestions([]);
  }

  async function saveOrder() {
    if (!form.customer_name || !form.address) return;
    setSaving(true);
    const { error } = await supabase.from('orders').insert({
      customer_name: form.customer_name,
      customer_phone: form.customer_phone,
      address: form.address,
      items: form.items,
      notes: form.notes,
      send_date: form.send_date || null,
      kg: parseFloat(form.kg) || 0,
      total_pc: parseInt(form.total_pc) || 0,
      ctn: parseInt(form.ctn) || 0,
      party_id: form.party_id || null,
      created_by: profile.id,
      status: 'pending'
    });
    if (!error) { setShowAdd(false); setForm(emptyForm); loadAll(); }
    setSaving(false);
  }

  async function assignOrder(orderId, deliveryBoyId) {
    await supabase.from('orders').update({
      assigned_to: deliveryBoyId,
      assigned_by: profile.id,
      status: 'assigned'
    }).eq('id', orderId);
    loadAll();
  }

  async function updateStatus(orderId, newStatus) {
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    loadAll();
  }

  const filtered = orders.filter(o => {
    if (filter !== 'all' && o.status !== filter) return false;
    if (search && !o.customer_name?.toLowerCase().includes(search.toLowerCase()) &&
        !o.tracking_number?.toLowerCase().includes(search.toLowerCase()) &&
        !o.address?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: 0 }}>Orders</h2>
        {isAdmin && (
          <button
            onClick={() => setShowAdd(true)}
            style={{
              background: 'linear-gradient(135deg, #f97316, #ef4444)',
              border: 'none', borderRadius: 10,
              color: '#fff', padding: '10px 20px',
              fontWeight: 600, fontSize: 14, cursor: 'pointer'
            }}
          >+ New Order</button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {['all', ...STATUS_OPTIONS].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            style={{
              padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
              background: filter === s ? (statusColor[s] || '#f97316') : 'rgba(255,255,255,0.06)',
              border: 'none', color: filter === s ? '#fff' : '#94a3b8', cursor: 'pointer'
            }}
          >{s === 'all' ? 'All' : s.replace('_', ' ').toUpperCase()}</button>
        ))}
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search..."
          style={{
            marginLeft: 'auto', padding: '6px 14px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 20, color: '#fff', fontSize: 13, outline: 'none'
          }}
        />
      </div>

      {/* Orders Table */}
      <div style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, overflow: 'hidden'
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                {['Tracking #','Party / Customer','Address','Status','KG / PC / CTN','Price','Send Date','Assigned To','Actions'].map(h => (
                  <th key={h} style={{ padding: '12px 14px', color: '#64748b', fontSize: 11, fontWeight: 600, textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(order => (
                <tr key={order.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }} onClick={() => setShowDetail(order)}>
                  <td style={{ padding: '12px 14px', color: '#f97316', fontSize: 12, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{order.tracking_number || '—'}</td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 13 }}>{order.customer_name}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{order.customer_phone}</div>
                  </td>
                  <td style={{ padding: '12px 14px', color: '#94a3b8', fontSize: 12, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.address}</td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{
                      background: `${statusColor[order.status]}20`,
                      color: statusColor[order.status],
                      borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap'
                    }}>{order.status?.replace(/_/g, ' ').toUpperCase()}</span>
                  </td>
                  <td style={{ padding: '12px 14px', color: '#94a3b8', fontSize: 12 }}>{order.kg}kg / {order.total_pc}pc / {order.ctn}ctn</td>
                  <td style={{ padding: '12px 14px', color: '#10b981', fontSize: 13, whiteSpace: 'nowrap' }}>Rs {order.total_price || 0}</td>
                  <td style={{ padding: '12px 14px', color: '#64748b', fontSize: 12, whiteSpace: 'nowrap' }}>{order.send_date || '—'}</td>
                  <td style={{ padding: '12px 14px', color: '#94a3b8', fontSize: 12 }}>{order.assigned_profile?.full_name || '—'}</td>
                  <td style={{ padding: '12px 14px' }} onClick={e => e.stopPropagation()}>
                    {(isTrackon || isSuperAdmin) && order.status === 'pending' && (
                      <select
                        defaultValue=""
                        onChange={e => { if (e.target.value) assignOrder(order.id, e.target.value); }}
                        style={{
                          background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: 6, color: '#e2e8f0', padding: '5px 8px', fontSize: 12, cursor: 'pointer'
                        }}
                      >
                        <option value="" disabled>Assign to...</option>
                        {deliveryBoys.map(db => (
                          <option key={db.id} value={db.id}>{db.full_name} {db.zone ? `(${db.zone})` : ''}</option>
                        ))}
                      </select>
                    )}
                    {order.status === 'assigned' && order.assigned_to === profile?.id && (
                      <button
                        onClick={() => updateStatus(order.id, 'out_for_delivery')}
                        style={{ background: '#7c3aed22', border: '1px solid #7c3aed44', borderRadius: 6, color: '#a78bfa', padding: '5px 10px', fontSize: 12, cursor: 'pointer' }}
                      >Start Delivery</button>
                    )}
                    {order.status === 'out_for_delivery' && order.assigned_to === profile?.id && (
                      <button
                        onClick={() => updateStatus(order.id, 'delivered')}
                        style={{ background: '#10b98122', border: '1px solid #10b98144', borderRadius: 6, color: '#34d399', padding: '5px 10px', fontSize: 12, cursor: 'pointer' }}
                      >Mark Delivered</button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={9} style={{ padding: 32, textAlign: 'center', color: '#475569' }}>No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Order Modal */}
      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: 32, width: 500, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ color: '#fff', margin: '0 0 20px' }}>New Order</h3>

            {/* Party name with autocomplete */}
            <div style={{ marginBottom: 14, position: 'relative' }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>Party Name *</label>
              <input
                value={form.customer_name}
                onChange={e => handlePartySearch(e.target.value)}
                placeholder="Type party name to auto-detect..."
                style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
              />
              {partySuggestions.length > 0 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, zIndex: 10, maxHeight: 200, overflowY: 'auto' }}>
                  {partySuggestions.map(p => (
                    <div
                      key={p.id}
                      onClick={() => selectParty(p)}
                      style={{ padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                      onMouseOver={e => e.currentTarget.style.background = 'rgba(249,115,22,0.1)'}
                      onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ color: '#e2e8f0', fontWeight: 600 }}>{p.name}</div>
                      <div style={{ color: '#64748b', fontSize: 12 }}>{p.address} · {p.phone}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Address */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>Address *</label>
              <input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full delivery address" style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none' }} />
            </div>

            {/* Phone */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>Phone</label>
              <input value={form.customer_phone} onChange={e => setForm(f => ({ ...f, customer_phone: e.target.value }))} placeholder="98XXXXXXXX" style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none' }} />
            </div>

            {/* KG / PC / CTN */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[['kg','KG','0.00'],['total_pc','Total PC','0'],['ctn','CTN','0']].map(([key,label,ph]) => (
                <div key={key}>
                  <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>{label}</label>
                  <input type="number" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder={ph} style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none' }} />
                </div>
              ))}
            </div>

            {/* Send Date */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>Send Date</label>
              <input type="date" value={form.send_date} onChange={e => setForm(f => ({ ...f, send_date: e.target.value }))} style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none', colorScheme: 'dark' }} />
            </div>

            {/* Items / Notes */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>Items</label>
              <input value={form.items} onChange={e => setForm(f => ({ ...f, items: e.target.value }))} placeholder="Item description" style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none' }} />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>Notes</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." rows={2} style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none', resize: 'vertical' }} />
            </div>

            {form.kg > 0 && (
              <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#34d399', fontSize: 14 }}>
                💰 Estimated Price: Rs {(parseFloat(form.kg) * 26).toFixed(2)} (@ Rs 26/kg)
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setShowAdd(false); setForm(emptyForm); }} style={{ flex: 1, padding: '11px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
              <button onClick={saveOrder} disabled={saving} style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg, #f97316, #ef4444)', border: 'none', borderRadius: 8, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>{saving ? 'Creating...' : 'Create Order'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: 32, width: 480, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <h3 style={{ color: '#fff', margin: 0 }}>Order Details</h3>
              <button onClick={() => setShowDetail(null)} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 20 }}>
              <div style={{ color: '#64748b', fontSize: 12 }}>Tracking Number</div>
              <div style={{ color: '#f97316', fontFamily: 'monospace', fontSize: 18, fontWeight: 700 }}>{showDetail.tracking_number || 'N/A'}</div>
            </div>

            {[
              ['Customer', showDetail.customer_name],
              ['Phone', showDetail.customer_phone],
              ['Address', showDetail.address],
              ['Items', showDetail.items],
              ['KG / PC / CTN', `${showDetail.kg}kg / ${showDetail.total_pc}pc / ${showDetail.ctn}ctn`],
              ['Price (@ Rs 26/kg)', `Rs ${showDetail.total_price || 0}`],
              ['Status', showDetail.status?.replace(/_/g, ' ').toUpperCase()],
              ['Assigned To', showDetail.assigned_profile?.full_name || '—'],
              ['Assigned By', showDetail.assigned_by_profile?.full_name || '—'],
              ['Send Date', showDetail.send_date || '—'],
              ['Assign Date', showDetail.assign_date ? new Date(showDetail.assign_date).toLocaleString() : '—'],
              ['Start Delivery', showDetail.start_delivery_date ? new Date(showDetail.start_delivery_date).toLocaleString() : '—'],
              ['Delivered At', showDetail.end_date ? new Date(showDetail.end_date).toLocaleString() : '—'],
              ['Notes', showDetail.notes || '—'],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ color: '#64748b', fontSize: 13 }}>{label}</span>
                <span style={{ color: '#e2e8f0', fontSize: 13, textAlign: 'right', maxWidth: 260 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
