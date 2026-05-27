import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabase';

export default function Reports() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => { loadOrders(); }, []);

  async function loadOrders() {
    setLoading(true);
    const { data } = await supabase
      .from('orders')
      .select('*, assigned_profile:assigned_to(full_name), created_profile:created_by(full_name)')
      .order('created_at', { ascending: false });
    setOrders(data || []);
    setLoading(false);
  }

  const filtered = orders.filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (dateFrom && o.send_date && o.send_date < dateFrom) return false;
    if (dateTo && o.send_date && o.send_date > dateTo) return false;
    return true;
  });

  const totalKg = filtered.reduce((s, o) => s + (parseFloat(o.kg) || 0), 0);
  const totalRevenue = totalKg * 26;
  const totalPc = filtered.reduce((s, o) => s + (parseInt(o.total_pc) || 0), 0);
  const totalCtn = filtered.reduce((s, o) => s + (parseInt(o.ctn) || 0), 0);
  const delivered = filtered.filter(o => o.status === 'delivered').length;
  const pending = filtered.filter(o => o.status === 'pending').length;

  function exportToExcel() {
    const rows = filtered.map(o => ({
      'Tracking #': o.tracking_number || '',
      'Party Name': o.customer_name,
      'Phone': o.customer_phone,
      'Address': o.address,
      'Status': o.status,
      'KG': o.kg,
      'Total PC': o.total_pc,
      'CTN': o.ctn,
      'Price (Rs)': o.total_price || (parseFloat(o.kg) * 26).toFixed(2),
      'Send Date': o.send_date || '',
      'Assign Date': o.assign_date ? new Date(o.assign_date).toLocaleString() : '',
      'Start Delivery': o.start_delivery_date ? new Date(o.start_delivery_date).toLocaleString() : '',
      'Delivered At': o.end_date ? new Date(o.end_date).toLocaleString() : '',
      'Assigned To': o.assigned_profile?.full_name || '',
      'Created By': o.created_profile?.full_name || '',
      'Notes': o.notes || '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = Object.keys(rows[0] || {}).map(() => ({ wch: 20 }));

    // Summary sheet
    const summary = [
      ['DeliverNP — Report Summary'],
      ['Generated', new Date().toLocaleString()],
      ['Period', `${dateFrom || 'All'} to ${dateTo || 'All'}`],
      [''],
      ['Total Orders', filtered.length],
      ['Delivered', delivered],
      ['Pending', pending],
      ['Total KG', totalKg.toFixed(2)],
      ['Total PC', totalPc],
      ['Total CTN', totalCtn],
      ['Rate (Rs/kg)', 26],
      ['Total Revenue (Rs)', totalRevenue.toFixed(2)],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summary);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, `DeliverNP_Report_${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  function printReport() {
    window.print();
  }

  const statStyle = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '20px' };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: 0 }}>Reports & Analytics</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={printReport} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: '#e2e8f0', padding: '10px 18px', fontSize: 14, cursor: 'pointer' }}>🖨 Print</button>
          <button onClick={exportToExcel} style={{ background: 'linear-gradient(135deg, #f97316, #ef4444)', border: 'none', borderRadius: 10, color: '#fff', padding: '10px 18px', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>⬇ Export Excel</button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <label style={{ color: '#64748b', fontSize: 12, display: 'block', marginBottom: 4 }}>From Date</label>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none', colorScheme: 'dark' }} />
        </div>
        <div>
          <label style={{ color: '#64748b', fontSize: 12, display: 'block', marginBottom: 4 }}>To Date</label>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ padding: '8px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none', colorScheme: 'dark' }} />
        </div>
        <div>
          <label style={{ color: '#64748b', fontSize: 12, display: 'block', marginBottom: 4 }}>Status</label>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: '8px 12px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 13, cursor: 'pointer' }}>
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="assigned">Assigned</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        {(dateFrom || dateTo || statusFilter !== 'all') && (
          <button onClick={() => { setDateFrom(''); setDateTo(''); setStatusFilter('all'); }} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, color: '#f87171', padding: '8px 14px', fontSize: 13, cursor: 'pointer', marginTop: 18 }}>✕ Clear</button>
        )}
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 28 }}>
        <div style={{ ...statStyle, borderLeft: '4px solid #f97316' }}>
          <div style={{ color: '#64748b', fontSize: 12 }}>Total Orders</div>
          <div style={{ color: '#fff', fontSize: 26, fontWeight: 700 }}>{filtered.length}</div>
        </div>
        <div style={{ ...statStyle, borderLeft: '4px solid #10b981' }}>
          <div style={{ color: '#64748b', fontSize: 12 }}>Delivered</div>
          <div style={{ color: '#10b981', fontSize: 26, fontWeight: 700 }}>{delivered}</div>
        </div>
        <div style={{ ...statStyle, borderLeft: '4px solid #f59e0b' }}>
          <div style={{ color: '#64748b', fontSize: 12 }}>Pending</div>
          <div style={{ color: '#f59e0b', fontSize: 26, fontWeight: 700 }}>{pending}</div>
        </div>
        <div style={{ ...statStyle, borderLeft: '4px solid #3b82f6' }}>
          <div style={{ color: '#64748b', fontSize: 12 }}>Total KG</div>
          <div style={{ color: '#fff', fontSize: 26, fontWeight: 700 }}>{totalKg.toFixed(1)}</div>
        </div>
        <div style={{ ...statStyle, borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ color: '#64748b', fontSize: 12 }}>Total PC</div>
          <div style={{ color: '#fff', fontSize: 26, fontWeight: 700 }}>{totalPc}</div>
        </div>
        <div style={{ ...statStyle, borderLeft: '4px solid #ec4899' }}>
          <div style={{ color: '#64748b', fontSize: 12 }}>Total CTN</div>
          <div style={{ color: '#fff', fontSize: 26, fontWeight: 700 }}>{totalCtn}</div>
        </div>
        <div style={{ ...statStyle, borderLeft: '4px solid #10b981', gridColumn: 'span 1' }}>
          <div style={{ color: '#64748b', fontSize: 12 }}>Revenue @ Rs 26/kg</div>
          <div style={{ color: '#10b981', fontSize: 22, fontWeight: 700 }}>Rs {totalRevenue.toFixed(0)}</div>
        </div>
      </div>

      {/* Orders Table */}
      <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between' }}>
          <h3 style={{ color: '#fff', fontSize: 15, fontWeight: 600, margin: 0 }}>Order Breakdown</h3>
          <span style={{ color: '#64748b', fontSize: 13 }}>{filtered.length} orders</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                {['Tracking #','Party','Address','KG','PC','CTN','Price','Status','Send Date','Delivered At'].map(h => (
                  <th key={h} style={{ padding: '11px 14px', color: '#64748b', fontSize: 11, fontWeight: 600, textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(o => (
                <tr key={o.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '11px 14px', color: '#f97316', fontSize: 12, fontFamily: 'monospace' }}>{o.tracking_number || '—'}</td>
                  <td style={{ padding: '11px 14px', color: '#e2e8f0', fontSize: 13 }}>{o.customer_name}</td>
                  <td style={{ padding: '11px 14px', color: '#64748b', fontSize: 12, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.address}</td>
                  <td style={{ padding: '11px 14px', color: '#e2e8f0', fontSize: 13 }}>{o.kg}</td>
                  <td style={{ padding: '11px 14px', color: '#94a3b8', fontSize: 13 }}>{o.total_pc}</td>
                  <td style={{ padding: '11px 14px', color: '#94a3b8', fontSize: 13 }}>{o.ctn}</td>
                  <td style={{ padding: '11px 14px', color: '#10b981', fontSize: 13, fontWeight: 600 }}>Rs {o.total_price || (parseFloat(o.kg) * 26).toFixed(0)}</td>
                  <td style={{ padding: '11px 14px' }}>
                    <span style={{ background: o.status === 'delivered' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.15)', color: o.status === 'delivered' ? '#34d399' : '#fbbf24', borderRadius: 5, padding: '2px 7px', fontSize: 11 }}>
                      {o.status?.replace(/_/g,' ').toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: '11px 14px', color: '#64748b', fontSize: 12 }}>{o.send_date || '—'}</td>
                  <td style={{ padding: '11px 14px', color: '#64748b', fontSize: 12 }}>{o.end_date ? new Date(o.end_date).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr style={{ background: 'rgba(249,115,22,0.06)', borderTop: '2px solid rgba(249,115,22,0.2)' }}>
                  <td colSpan={3} style={{ padding: '12px 14px', color: '#f97316', fontWeight: 700, fontSize: 13 }}>TOTALS</td>
                  <td style={{ padding: '12px 14px', color: '#f97316', fontWeight: 700 }}>{totalKg.toFixed(2)}</td>
                  <td style={{ padding: '12px 14px', color: '#f97316', fontWeight: 700 }}>{totalPc}</td>
                  <td style={{ padding: '12px 14px', color: '#f97316', fontWeight: 700 }}>{totalCtn}</td>
                  <td style={{ padding: '12px 14px', color: '#10b981', fontWeight: 700 }}>Rs {totalRevenue.toFixed(0)}</td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
