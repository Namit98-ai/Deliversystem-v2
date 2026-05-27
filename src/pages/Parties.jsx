import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function Parties() {
  const { profile } = useAuth();
  const [parties, setParties] = useState([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { loadParties(); }, []);

  async function loadParties() {
    const { data } = await supabase.from('parties').select('*').order('name');
    setParties(data || []);
  }

  async function saveParty() {
    if (!form.name || !form.address) return setError('Name and address are required');
    setSaving(true); setError('');
    const { error } = await supabase.from('parties').insert({
      ...form,
      created_by: profile.id
    });
    if (error) {
      if (error.code === '23505') setError('A party with this exact name and address already exists.');
      else setError(error.message);
    } else {
      setShowAdd(false);
      setForm({ name: '', address: '', phone: '' });
      loadParties();
    }
    setSaving(false);
  }

  async function deleteParty(id) {
    if (!confirm('Delete this party?')) return;
    await supabase.from('parties').delete().eq('id', id);
    loadParties();
  }

  const filtered = parties.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: 0 }}>Party Master List</h2>
          <p style={{ color: '#64748b', fontSize: 13, margin: '4px 0 0' }}>
            Parties auto-detect by name + address when creating orders
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          style={{
            background: 'linear-gradient(135deg, #f97316, #ef4444)',
            border: 'none', borderRadius: 10,
            color: '#fff', padding: '10px 20px',
            fontWeight: 600, fontSize: 14, cursor: 'pointer'
          }}
        >+ Add Party</button>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search by name or address..."
        style={{
          width: '100%', padding: '11px 16px',
          background: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 10, color: '#fff', fontSize: 14,
          marginBottom: 20, boxSizing: 'border-box', outline: 'none'
        }}
      />

      {/* Table */}
      <div style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, overflow: 'hidden'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
              {['Party Name', 'Address', 'Phone', 'Actions'].map(h => (
                <th key={h} style={{ padding: '14px 18px', color: '#64748b', fontSize: 12, fontWeight: 600, textAlign: 'left' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                <td style={{ padding: '13px 18px', color: '#e2e8f0', fontWeight: 600 }}>{p.name}</td>
                <td style={{ padding: '13px 18px', color: '#94a3b8' }}>{p.address}</td>
                <td style={{ padding: '13px 18px', color: '#94a3b8' }}>{p.phone || '—'}</td>
                <td style={{ padding: '13px 18px' }}>
                  <button
                    onClick={() => deleteParty(p.id)}
                    style={{
                      background: 'rgba(239,68,68,0.1)',
                      border: '1px solid rgba(239,68,68,0.2)',
                      borderRadius: 6, color: '#f87171',
                      padding: '5px 12px', fontSize: 12, cursor: 'pointer'
                    }}
                  >Delete</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={4} style={{ padding: 32, textAlign: 'center', color: '#475569' }}>No parties found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 16, padding: 32, width: 420, maxWidth: '90vw'
          }}>
            <h3 style={{ color: '#fff', margin: '0 0 20px' }}>Add New Party</h3>
            <p style={{ color: '#64748b', fontSize: 13, margin: '-12px 0 20px' }}>
              Note: Name + Address together must be unique. "Arun Biratnagar" and "Arun Ithari" are separate parties.
            </p>

            {['name', 'address', 'phone'].map(field => (
              <div key={field} style={{ marginBottom: 14 }}>
                <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6, textTransform: 'capitalize' }}>{field}</label>
                <input
                  value={form[field]}
                  onChange={e => setForm({ ...form, [field]: e.target.value })}
                  placeholder={field === 'name' ? 'e.g. Arun Biratnagar' : field === 'address' ? 'e.g. Biratnagar-5, Morang' : '98XXXXXXXX'}
                  style={{
                    width: '100%', padding: '10px 14px',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8, color: '#fff', fontSize: 14,
                    boxSizing: 'border-box', outline: 'none'
                  }}
                />
              </div>
            ))}

            {error && <div style={{ color: '#f87171', fontSize: 13, marginBottom: 14 }}>{error}</div>}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => { setShowAdd(false); setError(''); }}
                style={{
                  flex: 1, padding: '10px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 8, color: '#94a3b8', cursor: 'pointer'
                }}
              >Cancel</button>
              <button
                onClick={saveParty}
                disabled={saving}
                style={{
                  flex: 1, padding: '10px',
                  background: 'linear-gradient(135deg, #f97316, #ef4444)',
                  border: 'none', borderRadius: 8,
                  color: '#fff', fontWeight: 600, cursor: 'pointer'
                }}
              >{saving ? 'Saving...' : 'Add Party'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
