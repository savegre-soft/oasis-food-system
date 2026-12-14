const StatCard = ({ icon, label, value, sub, loading, accent = 'text-slate-800', bg = 'bg-slate-100', iconColor }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm p-5">
    <div className="flex items-center gap-2 mb-2">
      <div className={`p-1.5 rounded-lg ${bg} dark:bg-white/10`}>
        <span className={iconColor}>{icon}</span>
      </div>
      <p className="text-xs text-gray-500 dark:text-slate-400">{label}</p>
    </div>
    {loading ? (
      <div className="h-7 w-24 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
    ) : (
      <p className={`text-2xl font-bold truncate ${accent}`} title={typeof value === 'string' ? value : undefined}>{value}</p>
    )}
    {sub && <p className="text-xs text-gray-400 dark:text-slate-500 mt-1 truncate">{sub}</p>}
  </div>
);

export default StatCard;
