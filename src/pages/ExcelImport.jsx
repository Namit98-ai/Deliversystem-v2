import { useState } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const REQUIRED_COLS = ['Party Name', 'Address', 'Total PC', 'CTN', 'KG'];

export default function ExcelImport() {
  const { profile } = useAuth();
  const [rows, setRows] = useState([]);
  const [parties, setParties] = useState([]);
  const [preview, setPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState([]);

  async function loadParties() {
    const { data } = await supabase.from('parties').select('*');
    return data || [];
  }

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json(ws, { defval: '' });

    const errs = [];
    REQUIRED_COLS.forEach(col => {
      if (json.length > 0 && !(col in json[0])) errs.push(`Missing column: "${col}"`);
    });

    if (errs.length) { setErrors(errs); return; }

    const partyList = await loadParties();
    setParties(partyList);

    const processed = json.map((row, i) => {
      // Find party by name + address match
      const name = String(row['Party Name'] || '').trim();
      const address = String(row['Address'] || '').trim();
      const match = partyList.find(p =>
        p.name.toLowerCase() === name.toLowerCase() &&
        p.address.toLowerCase() === address.toLowerCase()
      );
      return {
        customer_name: name,
        address,
        customer_phone: match?.phone || '',
        party_id: match?.id || null,
        total_pc: parseInt(row['Total PC']) || 0,
        ctn: parseInt(row['CTN']) || 0,
        kg: parseFloat(row['KG']) || 0,
        items: String(row['Items'] || ''),
        notes: String(row['Notes'] || ''),
        send_date: row['Send Date'] ? String(row['Send Date']) : null,
        _matched: !!match,
        _rowNum: i + 2,
      };
    });

    setRows(processed);
    setPreview(true);
    setErrors([]);
    setResult(null);
  }

  async function importAll() {
    setImporting(true);
    let success = 0, failed = 0;
    for (const row of rows) {
      const { error } = await supabase.from('orders').insert({
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        address: row.address,
        party_id: row.party_id,
        total_pc: row.total_pc,
        ctn: row.ctn,
        kg: row.kg,
        items: row.items,
        notes: row.notes,
        send_date: row.send_date || null,
        created_by: profile.id,
        status: 'pending',
        price_per_kg: 26
      });
      if (error) failed++;
      else success++;
    }
    // Log import
    await supabase.from('excel_imports').insert({
      imported_by: profile.id,
      filename: 'import.xlsx',
      rows_imported: success
    });
    setResult({ success, failed });
    setImporting(false);
  }

  function downloadTemplate() {
    const headers = ['Party Name', 'Address', 'Total PC', 'CTN', 'KG', 'Items', 'Notes', 'Send Date'];
    const example = ['Ram Traders', 'Biratnagar-5, Morang', 10, 2, 15.5, 'Garments', 'Handle with care', '2026-05-27'];
    const ws = XLSX.utils.aoa_to_sheet([headers, example]);
    ws['!cols'] = headers.map(() => ({ wch: 20 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, 'DeliverNP_Import_Template.xlsx');
  }

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: 0 }}>Excel Import</h2>
          <p style={{ color: '#64748b', fontSize: 13, margin: '4px 0 0' }}>Upload an Excel sheet to bulk-create orders. Party phone auto-fills from master list.</p>
        </div>
        <button
          onClick={downloadTemplate}
          style={{
            background: 'rgba(16,185,129,0.15)',
            border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: 10, color: '#34d399',
            padding: '10px 20px', fontWeight: 600, fontSize: 14, cursor: 'pointer'
          }}
        >⬇ Download Template</button>
      </div>

      {/* Required columns info */}
      <div style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 12, padding: '16px 20px', marginBottom: 24 }}>
        <div style={{ color: '#93c5fd', fontWeight: 600, marginBottom: 8 }}>Required Columns in your Excel:</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {REQUIRED_COLS.map(c => (
            <span key={c} style={{ background: 'rgba(59,130,246,0.2)', borderRadius: 6, padding: '3px 10px', color: '#bfdbfe', fontSize: 13 }}>{c}</span>
          ))}
          <span style={{ color: '#64748b', fontSize: 13, alignSelf: 'center' }}>+ optional: Items, Notes, Send Date</span>
        </div>
      </div>

      {/* Upload zone */}
      <label style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        border: '2px dashed rgba(255,255,255,0.15)', borderRadius: 16, padding: '48px',
        cursor: 'pointer', marginBottom: 24,
        background: 'rgba(255,255,255,0.02)'
      }}>
        <span style={{ fontSize: 48, marginBottom: 12 }}>📊</span>
        <span style={{ color: '#e2e8f0', fontSize: 16, fontWeight: 600, marginBottom: 6 }}>Click to upload Excel file</span>
        <span style={{ color: '#64748b', fontSize: 13 }}>.xlsx or .xls files only</span>
        <input type="file" accept=".xlsx,.xls" onChange={handleFile} style={{ display: 'none' }} />
      </label>

      {/* Errors */}
      {errors.map((e, i) => (
        <div key={i} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '10px 14px', color: '#f87171', marginBottom: 8 }}>{e}</div>
      ))}

      {/* Preview */}
      {preview && rows.length > 0 && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ color: '#e2e8f0', fontWeight: 600 }}>
              Preview: {rows.length} rows · {rows.filter(r => r._matched).length} party matches · {rows.filter(r => !r._matched).length} unmatched
            </div>
            <button
              onClick={importAll}
              disabled={importing}
              style={{
                background: 'linear-gradient(135deg, #f97316, #ef4444)',
                border: 'none', borderRadius: 10,
                color: '#fff', padding: '10px 24px',
                fontWeight: 600, fontSize: 14, cursor: 'pointer'
              }}
            >{importing ? `Importing...` : `Import All ${rows.length} Orders`}</button>
          </div>

          {result && (
            <div style={{ background: result.failed ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', border: `1px solid rgba(${result.failed ? '239,68,68' : '16,185,129'},0.2)`, borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: result.failed ? '#f87171' : '#34d399', fontWeight: 600 }}>
              ✅ {result.success} imported successfully {result.failed > 0 ? `· ❌ ${result.failed} failed` : ''}
            </div>
          )}

          <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                    {['Row','Party Name','Address','Phone (auto)','KG','PC','CTN','Match','Price'].map(h => (
                      <th key={h} style={{ padding: '11px 14px', color: '#64748b', fontSize: 11, fontWeight: 600, textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '10px 14px', color: '#475569', fontSize: 12 }}>{row._rowNum}</td>
                      <td style={{ padding: '10px 14px', color: '#e2e8f0', fontSize: 13, fontWeight: 600 }}>{row.customer_name}</td>
                      <td style={{ padding: '10px 14px', color: '#94a3b8', fontSize: 12 }}>{row.address}</td>
                      <td style={{ padding: '10px 14px', color: row.customer_phone ? '#34d399' : '#475569', fontSize: 13 }}>{row.customer_phone || 'Not found'}</td>
                      <td style={{ padding: '10px 14px', color: '#e2e8f0', fontSize: 13 }}>{row.kg}</td>
                      <td style={{ padding: '10px 14px', color: '#e2e8f0', fontSize: 13 }}>{row.total_pc}</td>
                      <td style={{ padding: '10px 14px', color: '#e2e8f0', fontSize: 13 }}>{row.ctn}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ background: row._matched ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.15)', color: row._matched ? '#34d399' : '#f87171', borderRadius: 6, padding: '3px 8px', fontSize: 11, fontWeight: 600 }}>
                          {row._matched ? '✓ Matched' : '✗ New'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#10b981', fontSize: 13 }}>Rs {(row.kg * 26).toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
