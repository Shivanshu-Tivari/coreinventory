import { useState, useEffect } from 'react';
import { getWarehouses, createWarehouse, addLocation, deleteLocation } from '../services/api';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import toast from 'react-hot-toast';

export default function Settings() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [warehouseModal, setWarehouseModal] = useState(false);
  const [locationModal, setLocationModal] = useState(null);
  const [deleteLocId, setDeleteLocId] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', address: '' });
  const [locName, setLocName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    getWarehouses()
      .then(setWarehouses)
      .catch(() => toast.error('Failed to load warehouses'))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), []);

  const saveWarehouse = async () => {
    if (!form.name?.trim() || !form.code?.trim()) {
      toast.error('Name and code are required');
      return;
    }
    setSubmitting(true);
    try {
      await createWarehouse({
        name: form.name.trim(),
        code: form.code.trim(),
        address: form.address.trim() || null,
      });
      toast.success('Warehouse created');
      setWarehouseModal(false);
      setForm({ name: '', code: '', address: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const saveLocation = async () => {
    if (!locationModal || !locName?.trim()) {
      toast.error('Location name is required');
      return;
    }
    setSubmitting(true);
    try {
      await addLocation(locationModal.id, { name: locName.trim() });
      toast.success('Location added');
      setLocationModal(null);
      setLocName('');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDeleteLoc = async () => {
    if (!deleteLocId) return;
    try {
      await deleteLocation(deleteLocId);
      toast.success('Location deleted');
      setDeleteLocId(null);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-slate-900">Settings</h2>
        <button
          type="button"
          onClick={() => setWarehouseModal(true)}
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800"
        >
          Add Warehouse
        </button>
      </div>

      <div>
        <h3 className="text-md font-medium text-slate-800 mb-3">Warehouses & locations</h3>
        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : warehouses.length === 0 ? (
          <EmptyState icon="🏭" title="No warehouses" message="Add a warehouse to organize locations." />
        ) : (
          <div className="space-y-4">
            {warehouses.map((w) => (
              <div key={w.id} className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                  <span className="font-medium text-slate-900">{w.name}</span>
                  <span className="text-sm text-slate-500 font-mono">{w.code}</span>
                </div>
                {w.address && (
                  <p className="px-4 py-2 text-sm text-slate-600 border-b border-slate-100">{w.address}</p>
                )}
                <div className="p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-slate-700">Locations</span>
                    <button
                      type="button"
                      onClick={() => { setLocationModal(w); setLocName(''); }}
                      className="text-sm text-slate-900 hover:underline"
                    >
                      + Add location
                    </button>
                  </div>
                  {!w.locations?.length ? (
                    <p className="text-sm text-slate-500">No locations yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {w.locations.map((l) => (
                        <li key={l.id} className="flex justify-between items-center text-sm">
                          <span>{l.name}</span>
                          <button
                            type="button"
                            onClick={() => setDeleteLocId(l.id)}
                            className="text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {warehouseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setWarehouseModal(false)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Add Warehouse</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Code *</label>
                <input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="e.g. MW"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <textarea
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setWarehouseModal(false)} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={saveWarehouse} disabled={submitting} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {locationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setLocationModal(null)} aria-hidden="true" />
          <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Add location to {locationModal.name}</h3>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Location name *</label>
              <input
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="e.g. Rack A"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setLocationModal(null)} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={saveLocation} disabled={submitting} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteLocId}
        title="Delete location"
        message="Are you sure? Stock at this location will be affected."
        onConfirm={confirmDeleteLoc}
        onCancel={() => setDeleteLocId(null)}
      />
    </div>
  );
}
