import { useState, useEffect } from 'react';
import { getHistory, getProducts, exportHistory } from '../services/api';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

const TYPES = ['', 'Receipt', 'Delivery', 'Transfer', 'Adjustment'];

export default function History() {
  const [list, setList] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState({
    type: '',
    product_id: '',
    from: '',
    to: '',
  });

  const load = () => {
    setLoading(true);
    getHistory(filters)
      .then(setList)
      .catch(() => toast.error('Failed to load history'))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), [filters.type, filters.product_id, filters.from, filters.to]);
  useEffect(() => {
    getProducts().then(setProducts).catch(() => {});
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportHistory(filters);
      toast.success('CSV downloaded');
    } catch (err) {
      toast.error(err?.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h2 className="text-lg font-semibold text-slate-900">Move History</h2>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">All types</option>
            {TYPES.filter(Boolean).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={filters.product_id}
            onChange={(e) => setFilters((f) => ({ ...f, product_id: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm min-w-[160px]"
          >
            <option value="">All products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
            ))}
          </select>
          <input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            placeholder="From"
          />
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            placeholder="To"
          />
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 text-sm"
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={12} />
      ) : list.length === 0 ? (
        <EmptyState icon="📋" title="No move history" message="Validate receipts, deliveries or transfers to see entries." />
      ) : (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  <th className="px-4 py-2 font-medium text-slate-700">Date</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Type</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Reference</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Product</th>
                  <th className="px-4 py-2 font-medium text-slate-700">From</th>
                  <th className="px-4 py-2 font-medium text-slate-700">To</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Qty change</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Done by</th>
                </tr>
              </thead>
              <tbody>
                {list.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-2 text-slate-600">{new Date(row.created_at).toLocaleString()}</td>
                    <td className="px-4 py-2">{row.type}</td>
                    <td className="px-4 py-2">{row.reference_id}</td>
                    <td className="px-4 py-2">{row.product_name}</td>
                    <td className="px-4 py-2">{row.from_location_name || '—'}</td>
                    <td className="px-4 py-2">{row.to_location_name || '—'}</td>
                    <td className="px-4 py-2">{row.qty_change > 0 ? '+' : ''}{row.qty_change}</td>
                    <td className="px-4 py-2">{row.done_by_email || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
