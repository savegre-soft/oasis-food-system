// Tooltip genérico para gráficos Recharts de Estadísticas: respeta dark mode
// (a diferencia de `contentStyle`, que es un <div> inline y no acepta clases
// Tailwind), muestra la fecha completa del punto en vez del label truncado
// del eje X, y opcionalmente una fila extra (total, balance, etc.) vía `renderExtra`.
const ChartTooltip = ({ active, payload, label, formatter, renderExtra }) => {
  if (!active || !payload?.length) return null;

  const heading = payload[0]?.payload?.fullDate ?? label;
  const extra = renderExtra ? renderExtra(payload) : null;

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg px-3 py-2 text-xs min-w-[140px]">
      {heading && <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1.5">{heading}</p>}
      <div className="space-y-1">
        {payload.map((entry, i) => {
          const [val, name] = formatter
            ? formatter(entry.value, entry.name, entry)
            : [entry.value, entry.name];
          return (
            <div key={i} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: entry.color }} />
                {name}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-100 tabular-nums">{val}</span>
            </div>
          );
        })}
      </div>
      {extra && (
        <div className="flex items-center justify-between gap-4 mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-700">
          <span className="font-medium text-slate-500 dark:text-slate-400">{extra.label}</span>
          <span className="font-semibold text-slate-800 dark:text-slate-100 tabular-nums">{extra.value}</span>
        </div>
      )}
    </div>
  );
};

export default ChartTooltip;
