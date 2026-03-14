export default function EmptyState({ icon = '📭', title = 'No data', message }) {
  return (
    <div className="text-center py-12 text-slate-500">
      <span className="text-5xl block mb-3">{icon}</span>
      <p className="font-medium text-slate-700">{title}</p>
      {message && <p className="text-sm mt-1">{message}</p>}
    </div>
  );
}
