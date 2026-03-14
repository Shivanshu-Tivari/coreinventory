import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProducts, getCategories, getWarehouses, createProduct, createCategory, deleteProduct } from '../services/api';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import toast from 'react-hot-toast';

export default function Products() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({
    name: '', sku: '', category_id: '', unit: '', reorder_point: 0,
    initialQty: 0, warehouse_id: '', location_id: '', newCategory: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([getProducts(), getCategories(), getWarehouses()])
      .then(([p, c, w]) => {
        setProducts(p);
        setCategories(c);
        setWarehouses(w);
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), []);

  const filtered = products.filter(
    (p) => !q || p.name?.toLowerCase().includes(q.toLowerCase()) || p.sku?.toLowerCase().includes(q.toLowerCase())
  );

  const locations = form.warehouse_id
    ? (warehouses.find((w) => w.id === parseInt(form.warehouse_id, 10))?.locations || [])
    : [];

  const validate = () => {
    const e = {};
    if (!form.name?.trim()) e.name = 'Name is required';
    if (!form.sku?.trim()) e.sku = 'SKU is required';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleCreate = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      let catId = form.category_id ? parseInt(form.category_id, 10) : null;
      if (form.category_id === '__new__' && form.newCategory?.trim()) {
        const created = await createCategory({ name: form.newCategory.trim() });
        catId = created.id;
      }
      await createProduct({
        name: form.name.trim(),
        sku: form.sku.trim(),
        category_id: catId,
        unit: form.unit || null,
        reorder_point: form.reorder_point ?? 0,
        initialQty: form.initialQty ? parseFloat(form.initialQty) : 0,
        location_id: form.location_id ? parseInt(form.location_id, 10) : null,
      });
      toast.success('Product created');
      setModalOpen(false);
      setForm({ name: '', sku: '', category_id: '', unit: '', reorder_point: 0, initialQty: 0, warehouse_id: '', location_id: '', newCategory: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteProduct(deleteId);
      toast.success('Product deleted');
      setDeleteId(null);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-slate-900">Products</h2>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800"
        >
          Add Product
        </button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={10} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="📦" title="No products" message={q ? 'Try a different search.' : 'Add your first product.'} />
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  <th className="px-4 py-2 font-medium text-slate-700">SKU</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Name</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Category</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Unit</th>
                  <th className="px-4 py-2 font-medium text-slate-700">On Hand</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Reorder</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Location</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono">{p.sku}</td>
                    <td className="px-4 py-2">
                      <Link to={`/products/${p.id}`} className="text-slate-900 font-medium hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-2">{p.category_name || '—'}</td>
                    <td className="px-4 py-2">{p.unit || '—'}</td>
                    <td className="px-4 py-2">{p.onHand ?? 0}</td>
                    <td className="px-4 py-2">{p.reorder_point ?? 0}</td>
                    <td className="px-4 py-2">
                      {p.stock?.length ? p.stock.map((s) => `${s.location_name} (${s.qty})`).join(', ') : '—'}
                    </td>
                    <td className="px-4 py-2">
                      <Link to={`/products/${p.id}`} className="text-slate-600 hover:underline mr-2">View</Link>
                      <button type="button" onClick={() => handleDelete(p.id)} className="text-red-600 hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setModalOpen(false)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Add Product</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                {formErrors.name && <p className="text-sm text-red-600">{formErrors.name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">SKU *</label>
                <input
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
                {formErrors.sku && <p className="text-sm text-red-600">{formErrors.sku}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">— Select —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  <option value="__new__">+ Create new</option>
                </select>
                {form.category_id === '__new__' && (
                  <input
                    placeholder="New category name"
                    value={form.newCategory}
                    onChange={(e) => setForm((f) => ({ ...f, newCategory: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Unit</label>
                <input
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                  placeholder="e.g. kg, pcs"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reorder point</label>
                <input
                  type="number"
                  min="0"
                  value={form.reorder_point}
                  onChange={(e) => setForm((f) => ({ ...f, reorder_point: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Initial stock (optional)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.initialQty}
                  onChange={(e) => setForm((f) => ({ ...f, initialQty: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Warehouse (for initial stock)</label>
                <select
                  value={form.warehouse_id}
                  onChange={(e) => setForm((f) => ({ ...f, warehouse_id: e.target.value, location_id: '' }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="">— Select —</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              {locations.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                  <select
                    value={form.location_id}
                    onChange={(e) => setForm((f) => ({ ...f, location_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="">— Select —</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">
                Cancel
              </button>
              <button type="button" onClick={handleCreate} disabled={submitting} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete product"
        message="Are you sure? This cannot be undone."
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
