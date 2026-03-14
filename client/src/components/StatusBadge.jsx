const statusColors = {
  Draft: 'bg-gray-200 text-gray-800',
  Waiting: 'bg-yellow-200 text-yellow-900',
  Ready: 'bg-blue-200 text-blue-900',
  Done: 'bg-green-200 text-green-900',
  Canceled: 'bg-red-200 text-red-900',
};

export default function StatusBadge({ status }) {
  const cls = statusColors[status] || 'bg-gray-200 text-gray-800';
  return <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{status}</span>;
}
