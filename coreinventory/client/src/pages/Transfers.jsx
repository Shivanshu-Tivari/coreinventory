import { useState, useEffect } from 'react';
import {
  getTransfers,
  getTransferById,
  getWarehouses,
  getProducts,
  createTransfer,
  updateTransfer,
  validateTransfer,
} from '../services/api';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import toast from 'react-hot-toast';

function flattenLocations(warehouses) {
  const out = [];
  warehouses.forEach((w) => (w.locations || []).forEach((l) => out.push({ ...l, warehouseName: w.name })));
  return out;
}

export default function Transfers() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    fromLocationId: '',
    toLocationId: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
    lines: [{ productId: '', productName: '', qty: 0 }],
  });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    getTransfers()
      .then(setList)
      .catch(() => toast.error('Failed to load transfers'))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), []);
  useEffect(() => {
    if (modalOpen) {
      getWarehouses().then(setWarehouses);
      getProducts().then(setProducts);
    }
  }, [modalOpen]);

  const locations = flattenLocations(warehouses);

  const openCreate = () => {
    setEditingId(null);
    setDetail(null);
    setForm({
      fromLocationId: '',
      toLocationId: '',
      date: new Date().toISOString().slice(0, 10),
      notes: '',
      lines: [{ productId: '', productName: '', qty: 0 }],
    });
    setModalOpen(true);
  };

  const openEdit = async (id) => {
    setEditingId(id);
    const r = await getTransferById(id);
    setDetail(r);
    setForm({
      fromLocationId: r.from_location_id || '',
      toLocationId: r.to_location_id || '',
      date: r.date || new Date().toISOString().slice(0, 10),
      notes: r.notes || '',
      lines: (r.lines || []).map((l) => ({
        productId: l.product_id,
        productName: l.product_name,
        qty: l.qty ?? 0,
      })),
    });
    if (r.lines?.length === 0)
      setForm((f) => ({ ...f, lines: [...f.lines, { productId: '', productName: '', qty: 0 }] }));
    setModalOpen(true);
  };

  const addLine = () => {
    setForm((f) => ({ ...f, lines: [...f.lines, { productId: '', productName: '', qty: 0 }] }));
  };

  const setLine = (idx, field, value) => {
    setForm((f) => {
      const lines = [...f.lines];
      lines[idx] = { ...lines[idx], [field]: value };
      return { ...f, lines };
    });
  };

  const removeLine = (idx) => {
    setForm((f) => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }));
  };

  const saveDraft = async () => {
    setSubmitting(true);
    try {
      const payload = {
        fromLocationId: parseInt(form.fromLocationId, 10),
        toLocationId: parseInt(form.toLocationId, 10),
        date: form.date || null,
        notes: form.notes,
        lines: form.lines.filter((l) => l.productId).map((l) => ({
          productId: parseInt(l.productId, 10),
          qty: parseFloat(l.qty) || 0,
        })),
      };
      if (editingId) {
        await updateTransfer(editingId, payload);
        toast.success('Transfer updated');
      } else {
        await createTransfer(payload);
        toast.success('Transfer created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const validate = async () => {
    if (!editingId) return;
    setSubmitting(true);
    try {
      await validateTransfer(editingId);
      toast.success('Transfer validated — stock moved');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-slate-900">Transfers</h2>
        <button type="button" onClick={openCreate} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
          Create Transfer
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={8} />
      ) : list.length === 0 ? (
        <EmptyState icon="🔄" title="No transfers" message="Create a transfer between locations." />
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-2 font-medium text-slate-700">Reference</th>
                <th className="px-4 py-2 font-medium text-slate-700">From</th>
                <th className="px-4 py-2 font-medium text-slate-700">To</th>
                <th className="px-4 py-2 font-medium text-slate-700">Date</th>
                <th className="px-4 py-2 font-medium text-slate-700">Status</th>
                <th className="px-4 py-2 font-medium text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono">{r.reference}</td>
                  <td className="px-4 py-2">{r.from_location_name || '—'}</td>
                  <td className="px-4 py-2">{r.to_location_name || '—'}</td>
                  <td className="px-4 py-2">{r.date || '—'}</td>
                  <td className="px-4 py-2"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-2">
                    <button type="button" onClick={() => openEdit(r.id)} className="text-slate-900 hover:underline">
                      View / Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setModalOpen(false)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingId ? `Transfer ${detail?.reference}` : 'Create Transfer'}
              </h3>
            </div>
            <div className="p-4 overflow-y-auto space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">From location</label>
                  <select
                    value={form.fromLocationId}
                    onChange={(e) => setForm((f) => ({ ...f, fromLocationId: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="">— Select —</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>{l.warehouseName} / {l.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">To location</label>
                  <select
                    value={form.toLocationId}
                    onChange={(e) => setForm((f) => ({ ...f, toLocationId: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="">— Select —</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>{l.warehouseName} / {l.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-slate-700">Lines</label>
                  <button type="button" onClick={addLine} className="text-sm text-slate-900 hover:underline">+ Add line</button>
                </div>
                <div className="space-y-2">
                  {form.lines.map((line, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2 p-2 bg-slate-50 rounded-lg">
                      <select
                        value={line.productId}
                        onChange={(e) => {
                          const p = products.find((x) => x.id === parseInt(e.target.value, 10));
                          setLine(idx, 'productId', e.target.value);
                          setLine(idx, 'productName', p?.name || '');
                        }}
                        className="flex-1 min-w-[140px] px-2 py-1.5 border border-slate-300 rounded"
                      >
                        <option value="">Select product</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Qty"
                        value={line.qty || ''}
                        onChange={(e) => setLine(idx, 'qty', e.target.value)}
                        className="w-24 px-2 py-1.5 border border-slate-300 rounded"
                      />
                      <button type="button" onClick={() => removeLine(idx)} className="text-red-600 hover:underline text-sm">Remove</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">Cancel</button>
              {editingId && detail?.status !== 'Done' && (
                <button type="button" onClick={validate} disabled={submitting} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
                  {submitting ? 'Validating...' : 'Validate'}
                </button>
              )}
              <button type="button" onClick={saveDraft} disabled={submitting} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
                {submitting ? 'Saving...' : editingId ? 'Update' : 'Save Draft'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
