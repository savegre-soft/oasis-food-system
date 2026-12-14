import { useState } from 'react';

import { useExpenseStatistics } from '../hooks/useExpenseStatistics';
import { getThisMonth } from '../hooks/useDashboardData';
import DateRangeFilter from '../components/DateRangeFilter';
import GastosPanel from '../components/stats/GastosPanel';
import AuthRoles from '../components/auth/AuthRoles';

// Misma pantalla que la pestaña "Gastos" de /estadisticas (GastosPanel) —
// se deja esta ruta por compatibilidad con el enlace existente en el menú,
// pero reutiliza el panel en vez de reimplementar los gráficos, para no
// mantener dos copias de la misma lógica.
const ExpenseStadisticContent = () => {
  const [dateRange, setDateRange] = useState(getThisMonth);
  const { expenses, empCosts, loading, error } = useExpenseStatistics(dateRange);

  if (error) return <p className="p-8 text-red-500 dark:text-red-400 text-sm">Error: {error}</p>;

  return (
    <div className="p-8 bg-slate-50 dark:bg-slate-950 min-h-screen space-y-5">
      <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Estadística de Gastos</h1>

      <DateRangeFilter dateRange={dateRange} setDateRange={setDateRange} accent="orange" />

      <GastosPanel expenses={expenses} empCosts={empCosts} dateRange={dateRange} loading={loading} />
    </div>
  );
};

const ExpenseStadistic = () => (
  <AuthRoles rolesNames={['Finanzas', 'Administrador']}>
    <ExpenseStadisticContent />
  </AuthRoles>
);

export default ExpenseStadistic;
