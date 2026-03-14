import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../services/api';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch((err) => setError(err?.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={8} />;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!data) return <EmptyState title="No dashboard data" />;

  const kpis = [
    { label: 'Total Products', value: data.totalProducts, path: '/products' },
    { label: 'Low Stock', value: data.lowStockCount, path: '/products', alert: true },
    { label: 'Out of Stock', value: data.outOfStockCount, path: '/products', alert: true },
    { label: 'Pending Receipts', value: data.pendingReceipts, path: '/receipts' },
    { label: 'Pending Deliveries', value: data.pendingDeliveries, path: '/deliveries' },
    { label: 'Scheduled Transfers', value: data.scheduledTransfers, path: '/transfers' },
  ];

  return (
    <div className="space-y-6">
      {data.lowStockCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
          <p className="text-amber-800 font-medium">Low stock alert: {data.lowStockCount} product(s) below reorder point.</p>
          <Link to="/products" className="text-amber-900 font-medium hover:underline">View products</Link>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((k) => (
          <Link key={k.label} to={k.path} className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm hover:border-slate-300 transition-colors">
            <p className="text-sm text-slate-600">{k.label}</p>
            <p className={`text-2xl font-bold mt-1 ${k.alert && k.value > 0 ? 'text-amber-600' : 'text-slate-900'}`}>{k.value}</p>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <h2 className="px-4 py-3 font-semibold text-slate-900 border-b border-slate-200">Recent activity</h2>
        {!data.recentActivity?.length ? (
          <EmptyState icon="📋" title="No recent activity" message="Validate receipts or deliveries to see history." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  <th className="px-4 py-2 font-medium text-slate-700">Date</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Type</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Product</th>
                  <th className="px-4 py-2 font-medium text-slate-700">From</th>
                  <th className="px-4 py-2 font-medium text-slate-700">To</th>
                  <th className="px-4 py-2 font-medium text-slate-700">Qty change</th>
                </tr>
              </thead>
              <tbody>
                {data.recentActivity.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-2 text-slate-600">{new Date(row.created_at).toLocaleString()}</td>
                    <td className="px-4 py-2">{row.type}</td>
                    <td className="px-4 py-2">{row.product_name}</td>
                    <td className="px-4 py-2">{row.from_location_name || '—'}</td>
                    <td className="px-4 py-2">{row.to_location_name || '—'}</td>
                    <td className="px-4 py-2">{row.qty_change > 0 ? '+' : ''}{row.qty_change}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
