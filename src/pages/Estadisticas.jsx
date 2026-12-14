import { useState } from 'react';
import { useExpenseStatistics } from '../hooks/useExpenseStatistics';
import { usePaymentStatistics } from '../hooks/usePaymentStatistics';
import { getThisMonth } from '../hooks/useDashboardData';

import DateRangeFilter from '../components/DateRangeFilter';
import GastosPanel from '../components/stats/GastosPanel';
import IngresosPanel from '../components/stats/IngresosPanel';
import ComparativaPanel from '../components/stats/ComparativaPanel';
import PlanillaPanel from '../components/stats/PlanillaPanel';
import ComboBulkPanel from '../components/stats/ComboBulkPanel';
import AuthRoles from '../components/auth/AuthRoles';

const TABS = [
  { key: 'gastos',      label: 'Gastos',            accent: 'orange'  },
  { key: 'ingresos',    label: 'Ingresos',           accent: 'emerald' },
  { key: 'comparativa', label: 'Gastos vs Ingresos', accent: 'blue'    },
  { key: 'planilla',    label: 'Planilla',            accent: 'indigo'  },
  { key: 'combos',      label: 'Combos y Ventas Masivas', accent: 'violet' },
];

// Clases del tab activo por color de acento — coherente con ACCENT de DateRangeFilter.
const TAB_ACTIVE_CLASS = {
  orange:  'bg-orange-500 text-white',
  emerald: 'bg-emerald-600 text-white',
  blue:    'bg-blue-600 text-white',
  indigo:  'bg-indigo-600 text-white',
  violet:  'bg-violet-600 text-white',
};

const Estadisticas = () => {
  const [tab, setTab] = useState('gastos');
  const [dateRange, setDateRange] = useState(getThisMonth);

  const { expenses, empCosts, loading: loadingExp, error: errExp } = useExpenseStatistics(dateRange);
  const { payments, loading: loadingPay, error: errPay } = usePaymentStatistics(dateRange);

  const loading = loadingExp || loadingPay;
  const error   = errExp || errPay;
  const currentAccent = TABS.find((t) => t.key === tab)?.accent ?? 'emerald';

  if (error) return <p className="p-8 text-red-500 dark:text-red-400 text-sm">Error: {error}</p>;

  return (

    <AuthRoles rolesNames={['Finanzas', 'Administrador']}>
    <div className="p-8 bg-slate-50 dark:bg-slate-950 min-h-screen space-y-5">
      <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Estadísticas Financieras</h1>

      <DateRangeFilter dateRange={dateRange} setDateRange={setDateRange} accent={currentAccent} />

      <div className="flex bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden w-fit">
        {TABS.map(({ key, label, accent }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-5 py-2.5 text-sm font-medium transition ${
              tab === key
                ? TAB_ACTIVE_CLASS[accent]
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'gastos'      && <GastosPanel     expenses={expenses} empCosts={empCosts} dateRange={dateRange} loading={loading} />}
      {tab === 'ingresos'    && <IngresosPanel    payments={payments} dateRange={dateRange} loading={loading} />}
      {tab === 'comparativa' && <ComparativaPanel expenses={expenses} empCosts={empCosts} payments={payments} dateRange={dateRange} loading={loading} />}
      {tab === 'planilla'    && <PlanillaPanel    empCosts={empCosts} dateRange={dateRange} loading={loading} />}
      {tab === 'combos'      && <ComboBulkPanel   payments={payments} dateRange={dateRange} loading={loading} />}
    </div>
    </AuthRoles>
  );
};

export default Estadisticas;
