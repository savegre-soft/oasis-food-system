import { Info } from 'lucide-react';

const StatCard = ({ icon, label, value, sub, loading, info, accent = 'text-slate-800', bg = 'bg-slate-100', iconColor }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm p-5">
    <div className="flex items-center gap-2 mb-2">
      <div className={`p-1.5 rounded-lg ${bg} dark:bg-white/10`}>
        <span className={iconColor}>{icon}</span>
      </div>
      <p className="text-xs text-gray-500 dark:text-slate-400">{label}</p>
      {info && (
        <span className="relative group ml-auto shrink-0">
          <Info size={13} className="text-slate-300 dark:text-slate-600 cursor-help" />
          <span className="pointer-events-none absolute right-0 top-full mt-1.5 z-20 hidden group-hover:block w-52 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-[11px] leading-snug px-2.5 py-2 shadow-lg">
            {info}
          </span>
        </span>
      )}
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
