import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const ROLE_OPTIONS = {
  super_admin: ['admin', 'trackon_courier', 'delivery_boy'],
  admin: ['trackon_courier', 'delivery_boy'],
  trackon_courier: ['delivery_boy'],
};

const roleLabel = {
  super_admin: { label: 'Super Admin', color: '#ef4444' },
  admin: { label: 'Admin', color: '#f97316' },
  trackon_courier: { label: 'Trackon Courier', color: '#3b82f6' },
  delivery_boy: { label: 'Delivery Boy', color: '#10b981' },
};

export default function Staff() {
  const { profile } = useAuth();
  const [staff, setStaff] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', role: 'delivery_boy', zone: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { loadStaff(); }, []);

  async function loadStaff() {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setStaff(data || []);
  }

  async function addStaff() {
    if (!form.full_name || !form.email || !form.password) return setError('Name, email and password are required');
    setSaving(true);
    setError('');

    try {
      // Create auth user with email confirmation
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { full_name: form.full_name },
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (signUpErr) {
        const errorMsg = signUpErr.message.includes('already registered')
          ? 'Email already registered.'
          : signUpErr.message;
        setError(errorMsg);
        setSaving(false);
        return;
      }

      if (data?.user) {
        // Create profile for the new user
        const { error: profileErr } = await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: form.full_name,
          phone: form.phone,
          role: form.role,
          zone: form.zone
        });

        if (profileErr) {
          setError(`Profile creation failed: ${profileErr.message}`);
          setSaving(false);
          return;
        }

        setShowAdd(false);
        setForm({ full_name: '', email: '', phone: '', password: '', role: 'delivery_boy', zone: '' });
        loadStaff();
        setError('');
      }
    } catch (err) {
      setError(`Unexpected error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function updateRole(id, newRole) {
    await supabase.from('profiles').update({ role: newRole }).eq('id', id);
    loadStaff();
  }

  const allowedRoles = ROLE_OPTIONS[profile?.role] || [];

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: 0 }}>Staff Management</h2>
          <p style={{ color: '#64748b', fontSize: 13, margin: '4px 0 0' }}>Manage delivery boys, couriers, and admins</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          style={{
            background: 'linear-gradient(135deg, #f97316, #ef4444)',
            border: 'none', borderRadius: 10,
            color: '#fff', padding: '10px 20px',
            fontWeight: 600, fontSize: 14, cursor: 'pointer'
          }}
        >+ Add Staff</button>
      </div>

      {/* Staff Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {staff.map(s => {
          const rl = roleLabel[s.role] || { label: s.role, color: '#64748b' };
          return (
            <div key={s.id} style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 14, padding: 20,
              borderTop: `3px solid ${rl.color}`
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12,
                  background: `${rl.color}22`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: rl.color, fontSize: 18, fontWeight: 700
                }}>
                  {s.full_name?.[0]?.toUpperCase() || '?'}
                </div>
                <span style={{ background: `${rl.color}22`, color: rl.color, borderRadius: 6, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>{rl.label}</span>
              </div>
              <div style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 15 }}>{s.full_name}</div>
              <div style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>{s.phone || 'No phone'}</div>
              {s.zone && <div style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>📍 {s.zone}</div>}
              <div style={{ color: '#334155', fontSize: 11, marginTop: 6 }}>{new Date(s.created_at).toLocaleDateString()}</div>

              {/* Role change - only if user has permission to change this person's role */}
              {profile?.role === 'super_admin' && s.id !== profile.id && (
                <select
                  value={s.role}
                  onChange={e => updateRole(s.id, e.target.value)}
                  style={{ marginTop: 12, width: '100%', padding: '7px 10px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#e2e8f0', fontSize: 12, cursor: 'pointer' }}
                >
                  {Object.keys(roleLabel).map(r => (
                    <option key={r} value={r}>{roleLabel[r].label}</option>
                  ))}
                </select>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Staff Modal */}
      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: 32, width: 420, maxWidth: '100%' }}>
            <h3 style={{ color: '#fff', margin: '0 0 20px' }}>Add Staff Member</h3>

            {[
              ['full_name', 'Full Name', 'text', 'Ram Bahadur'],
              ['email', 'Email', 'email', 'ram@delivernp.com'],
              ['phone', 'Phone', 'tel', '98XXXXXXXX'],
              ['password', 'Password', 'password', 'Min 6 characters'],
              ['zone', 'Zone / Area', 'text', 'Kathmandu, Biratnagar...'],
            ].map(([key, label, type, ph]) => (
              <div key={key} style={{ marginBottom: 14 }}>
                <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>{label}</label>
                <input
                  type={type}
                  value={form[key]}
                  onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                  placeholder={ph}
                  style={{ width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
                />
              </div>
            ))}

            <div style={{ marginBottom: 20 }}>
              <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>Role</label>
              <select
                value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                style={{ width: '100%', padding: '10px 14px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 14 }}
              >
                {allowedRoles.map(r => (
                  <option key={r} value={r}>{roleLabel[r]?.label || r}</option>
                ))}
              </select>
            </div>

            {error && <div style={{ color: '#f87171', fontSize: 13, marginBottom: 14 }}>{error}</div>}

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => { setShowAdd(false); setError(''); }} style={{ flex: 1, padding: '10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
              <button onClick={addStaff} disabled={saving} style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg, #f97316, #ef4444)', border: 'none', borderRadius: 8, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>{saving ? 'Adding...' : 'Add Staff'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
