import { useState, useEffect } from 'react';
import {
  getAdjustments,
  getProducts,
  getWarehouses,
  getStock,
  createAdjustment,
  applyAdjustment,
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

const REASONS = ['Damaged', 'Lost', 'Found', 'Count Error', 'Other'];

export default function Adjustments() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    productId: '',
    locationId: '',
    countedQty: '',
    reason: '',
    notes: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const [submitting, setSubmitting] = useState(false);
  const [recordedQty, setRecordedQty] = useState(null);

  const load = () => {
    setLoading(true);
    getAdjustments()
      .then(setList)
      .catch(() => toast.error('Failed to load adjustments'))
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
    setForm({
      productId: '',
      locationId: '',
      countedQty: '',
      reason: '',
      notes: '',
      date: new Date().toISOString().slice(0, 10),
    });
    setRecordedQty(null);
    setModalOpen(true);
  };

  const handleApply = async (id) => {
    try {
      await applyAdjustment(id);
      toast.success('Adjustment applied');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    }
  };

  useEffect(() => {
    if (!form.productId || !form.locationId) {
      setRecordedQty(null);
      return;
    }
    getStock()
      .then((rows) => {
        const s = rows.find(
          (r) => r.product_id === parseInt(form.productId, 10) && r.location_id === parseInt(form.locationId, 10)
        );
        setRecordedQty(s ? Number(s.qty) : 0);
      })
      .catch(() => setRecordedQty(null));
  }, [form.productId, form.locationId]);

  const difference =
    form.countedQty !== '' && recordedQty !== null
      ? (parseFloat(form.countedQty) || 0) - recordedQty
      : null;

  const saveAdjustment = async () => {
    if (!form.productId || !form.locationId || form.countedQty === '') {
      toast.error('Product, location and counted quantity are required');
      return;
    }
    setSubmitting(true);
    try {
      await createAdjustment({
        productId: parseInt(form.productId, 10),
        locationId: parseInt(form.locationId, 10),
        countedQty: parseFloat(form.countedQty),
        reason: form.reason || null,
        notes: form.notes || null,
        date: form.date || null,
      });
      toast.success('Adjustment created');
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
        <h2 className="text-lg font-semibold text-slate-900">Inventory Adjustments</h2>
        <button type="button" onClick={openCreate} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
          Create Adjustment
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={8} />
      ) : list.length === 0 ? (
        <EmptyState icon="✏️" title="No adjustments" message="Create an adjustment to correct stock counts." />
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-2 font-medium text-slate-700">Reference</th>
                <th className="px-4 py-2 font-medium text-slate-700">Product</th>
                <th className="px-4 py-2 font-medium text-slate-700">Location</th>
                <th className="px-4 py-2 font-medium text-slate-700">Recorded</th>
                <th className="px-4 py-2 font-medium text-slate-700">Counted</th>
                <th className="px-4 py-2 font-medium text-slate-700">Difference</th>
                <th className="px-4 py-2 font-medium text-slate-700">Status</th>
                <th className="px-4 py-2 font-medium text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-2 font-mono">{r.reference}</td>
                  <td className="px-4 py-2">{r.product_name || '—'}</td>
                  <td className="px-4 py-2">{r.location_name || '—'}</td>
                  <td className="px-4 py-2">{r.recorded_qty ?? '—'}</td>
                  <td className="px-4 py-2">{r.counted_qty ?? '—'}</td>
                  <td className="px-4 py-2">{r.difference != null ? (r.difference > 0 ? '+' : '') + r.difference : '—'}</td>
                  <td className="px-4 py-2"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-2">
                    {r.status === 'Draft' && (
                      <button type="button" onClick={() => handleApply(r.id)} className="text-green-600 hover:underline">
                        Apply
                      </button>
                    )}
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
          <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Create Adjustment</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Product</label>
                <select
                  value={form.productId}
                  onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">— Select —</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                <select
                  value={form.locationId}
                  onChange={(e) => setForm((f) => ({ ...f, locationId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">— Select —</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>{l.warehouseName} / {l.name}</option>
                  ))}
                </select>
              </div>
              {recordedQty !== null && (
                <p className="text-sm text-slate-600">Recorded qty (from stock): <strong>{recordedQty}</strong></p>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Physical count (counted qty) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.countedQty}
                  onChange={(e) => setForm((f) => ({ ...f, countedQty: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              {difference !== null && (
                <p className="text-sm">Difference: <strong>{difference > 0 ? '+' : ''}{difference}</strong></p>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
                <select
                  value={form.reason}
                  onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">— Select —</option>
                  {REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={saveAdjustment} disabled={submitting} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
                {submitting ? 'Saving...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
