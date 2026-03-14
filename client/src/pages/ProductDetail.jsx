import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProductById } from '../services/api';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getProductById(id)
      .then(setProduct)
      .catch((err) => setError(err?.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!product) return <EmptyState title="Product not found" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Link to="/products" className="hover:underline">Products</Link>
        <span>/</span>
        <span className="text-slate-900">{product.name}</span>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Product info</h2>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <dt className="text-slate-600">Name</dt>
          <dd className="font-medium">{product.name}</dd>
          <dt className="text-slate-600">SKU</dt>
          <dd className="font-mono">{product.sku}</dd>
          <dt className="text-slate-600">Category</dt>
          <dd>{product.category_name || '—'}</dd>
          <dt className="text-slate-600">Unit</dt>
          <dd>{product.unit || '—'}</dd>
          <dt className="text-slate-600">Reorder point</dt>
          <dd>{product.reorder_point ?? 0}</dd>
        </dl>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <h2 className="px-4 py-3 font-semibold text-slate-900 border-b border-slate-200">Stock by location</h2>
        {!product.stock?.length ? (
          <EmptyState icon="📦" title="No stock" message="Add stock via receipts or adjustments." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-2 font-medium text-slate-700">Location</th>
                <th className="px-4 py-2 font-medium text-slate-700">Warehouse</th>
                <th className="px-4 py-2 font-medium text-slate-700">Quantity</th>
              </tr>
            </thead>
            <tbody>
              {product.stock.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-4 py-2">{s.location_name}</td>
                  <td className="px-4 py-2">{s.warehouse_name}</td>
                  <td className="px-4 py-2">{s.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <h2 className="px-4 py-3 font-semibold text-slate-900 border-b border-slate-200">Move history</h2>
        {!product.moveHistory?.length ? (
          <EmptyState icon="📋" title="No move history" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left">
                <th className="px-4 py-2 font-medium text-slate-700">Date</th>
                <th className="px-4 py-2 font-medium text-slate-700">Type</th>
                <th className="px-4 py-2 font-medium text-slate-700">Reference</th>
                <th className="px-4 py-2 font-medium text-slate-700">Qty change</th>
              </tr>
            </thead>
            <tbody>
              {product.moveHistory.map((row) => (
                <tr key={row.id} className="border-t border-slate-100">
                  <td className="px-4 py-2 text-slate-600">{new Date(row.created_at).toLocaleString()}</td>
                  <td className="px-4 py-2">{row.type}</td>
                  <td className="px-4 py-2">{row.reference_id}</td>
                  <td className="px-4 py-2">{row.qty_change > 0 ? '+' : ''}{row.qty_change}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
