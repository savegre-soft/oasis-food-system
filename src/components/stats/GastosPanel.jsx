import { useMemo } from 'react';
import { DollarSign, Users, TrendingDown, Hash } from 'lucide-react';
import {
  BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

import ChartCard from '../ChartCard';
import ChartTooltip from '../ChartTooltip';
import StatCard from './StatCard';
import {
  isoWeekMonday, fmtCRC, fmtFullDate, fmtWeekLabel, fmtCRCWithPct, renderDonutLabel,
  EXP_COLOR, EMP_COLOR, CATEGORY_COLORS, AXIS_TICK, AXIS_STROKE, GRID_STROKE,
} from '../../utils/chartUtils';

const GastosPanel = ({ expenses, empCosts, dateRange, loading }) => {
  const periodLabel = `${dateRange.from} → ${dateRange.to}`;

  const { combinedByDay, categoryData, weeklyData, totalExpenses, totalEmp } = useMemo(() => {
    const dayMap = {};
    const empDayMap = {};
    for (
      let d = new Date(dateRange.from + 'T00:00:00');
      d <= new Date(dateRange.to + 'T00:00:00');
      d.setDate(d.getDate() + 1)
    ) {
      const key = d.toISOString().split('T')[0];
      dayMap[key] = 0;
      empDayMap[key] = 0;
    }

    const categoryMap = {};
    const weekMap = {};

    expenses.forEach((e) => {
      const amt = e.amount || 0;
      if (e.expense_date in dayMap) dayMap[e.expense_date] += amt;
      const catName = e.expense_categories?.name || 'Otros';
      categoryMap[catName] = (categoryMap[catName] || 0) + amt;
      const wk = isoWeekMonday(e.expense_date);
      if (!weekMap[wk]) weekMap[wk] = { gastos: 0, personal: 0 };
      weekMap[wk].gastos += amt;
    });

    empCosts.forEach((e) => {
      const amt = e.Amount || 0;
      if (e.WorkDate in empDayMap) empDayMap[e.WorkDate] += amt;
      const wk = isoWeekMonday(e.WorkDate);
      if (!weekMap[wk]) weekMap[wk] = { gastos: 0, personal: 0 };
      weekMap[wk].personal += amt;
    });

    const combinedByDay = Object.keys(dayMap).sort().reduce((acc, date) => {
      const prev = acc[acc.length - 1];
      const acumGastos = (prev?.acumGastos ?? 0) + dayMap[date];
      const acumPersonal = (prev?.acumPersonal ?? 0) + empDayMap[date];
      acc.push({
        date: date.slice(5).replace('-', '/'),
        fullDate: fmtFullDate(date),
        gastos: dayMap[date],
        personal: empDayMap[date],
        total: dayMap[date] + empDayMap[date],
        acumGastos,
        acumPersonal,
        acumTotal: acumGastos + acumPersonal,
      });
      return acc;
    }, []);

    const categoryData = Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const weeklyData = Object.entries(weekMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, { gastos, personal }]) => ({
        semana: date.slice(5).replace('-', '/'), fullDate: fmtWeekLabel(date), gastos, personal, total: gastos + personal,
      }));

    const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const totalEmp = empCosts.reduce((s, e) => s + (e.Amount || 0), 0);

    return { combinedByDay, categoryData, weeklyData, totalExpenses, totalEmp };
  }, [expenses, empCosts, dateRange]);

  const totalCombined = totalExpenses + totalEmp;
  const categoryTotal = categoryData.reduce((s, c) => s + c.value, 0);

  const dayTooltipFormatter = (v, n) => [fmtCRC(v), n === 'gastos' ? 'Operativos' : 'Personal'];
  const dayTotalRow = (payload) => ({
    label: 'Total',
    value: fmtCRC(payload.reduce((s, p) => s + (p.value || 0), 0)),
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard loading={loading} icon={<DollarSign size={14} />} label="Gastos operativos"  value={fmtCRC(totalExpenses)} sub={`${expenses.length} registros`}  accent="text-orange-500" bg="bg-orange-50" iconColor="text-orange-500" info="Suma de gastos operativos registrados en el período (tabla expenses). No incluye el costo de planilla." />
        <StatCard loading={loading} icon={<Users size={14} />}      label="Costo de personal"  value={fmtCRC(totalEmp)}      sub={`${empCosts.length} registros`} accent="text-indigo-500" bg="bg-indigo-50" iconColor="text-indigo-500" info="Costo bruto de planilla en el período, antes de restar deducciones (CCSS, etc.)." />
        <StatCard loading={loading} icon={<TrendingDown size={14} />} label="Total combinado"  value={fmtCRC(totalCombined)} sub={periodLabel}                                    accent="text-slate-800"  bg="bg-slate-100" iconColor="text-slate-600" info="Gastos operativos + costo bruto de personal. No es un balance: no considera ingresos." />
        <StatCard loading={loading} icon={<Hash size={14} />}        label="Registros totales" value={(expenses.length + empCosts.length).toLocaleString()} sub={`${expenses.length} gastos · ${empCosts.length} personal`} accent="text-slate-700" bg="bg-slate-100" iconColor="text-slate-500" info="Cantidad de filas contadas (gastos + registros de planilla), no de categorías ni empleados únicos." />
      </div>

      <ChartCard title="Gastos por día" loading={loading}>
        {combinedByDay.every((d) => d.total === 0) ? (
          <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin gastos en el período</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={combinedByDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="date" tick={AXIS_TICK} interval={Math.max(0, Math.floor(combinedByDay.length / 10) - 1)} stroke={AXIS_STROKE} />
              <YAxis tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip formatter={dayTooltipFormatter} renderExtra={dayTotalRow} />} />
              <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} formatter={(v) => (v === 'gastos' ? 'Operativos' : 'Personal')} />
              <Bar dataKey="gastos" stackId="a" fill={EXP_COLOR} maxBarSize={32} />
              <Bar dataKey="personal" stackId="a" fill={EMP_COLOR} radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <ChartCard title="Flujo acumulado de gastos" loading={loading}>
        {combinedByDay.every((d) => d.acumTotal === 0) ? (
          <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin gastos en el período</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={combinedByDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="sGradExp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={EXP_COLOR} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={EXP_COLOR} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="sGradEmp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={EMP_COLOR} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={EMP_COLOR} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="date" tick={AXIS_TICK} interval={Math.max(0, Math.floor(combinedByDay.length / 10) - 1)} stroke={AXIS_STROKE} />
              <YAxis tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip
                formatter={(v, n) => [fmtCRC(v), n === 'acumGastos' ? 'Acum. Operativos' : 'Acum. Personal']}
                renderExtra={(payload) => ({ label: 'Acum. total', value: fmtCRC(payload.reduce((s, p) => s + (p.value || 0), 0)) })}
              />} />
              <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 12 }} formatter={(v) => (v === 'acumGastos' ? 'Operativos (acum.)' : 'Personal (acum.)')} />
              <Area type="monotone" dataKey="acumGastos" stroke={EXP_COLOR} strokeWidth={2} fill="url(#sGradExp)" dot={false} activeDot={{ r: 4 }} />
              <Area type="monotone" dataKey="acumPersonal" stroke={EMP_COLOR} strokeWidth={2} fill="url(#sGradEmp)" dot={false} activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Distribución por categoría" loading={loading}>
          {categoryData.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin datos</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="45%" innerRadius={65} outerRadius={100} dataKey="value" labelLine={false} label={renderDonutLabel}>
                  {categoryData.map((_, i) => <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip formatter={(v, n) => [fmtCRCWithPct(v, categoryTotal), n]} />} />
                <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Gastos por categoría" loading={loading}>
          {categoryData.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin datos</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart layout="vertical" data={categoryData} margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" width={120} tick={AXIS_TICK} stroke={AXIS_STROKE} />
                <Tooltip content={<ChartTooltip formatter={(v) => [fmtCRCWithPct(v, categoryTotal), 'Total']} />} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={24}>
                  {categoryData.map((_, i) => <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {weeklyData.length > 1 && (
        <ChartCard title="Comparativa semanal" sub="Operativos vs Personal por semana" loading={loading}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weeklyData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="semana" tick={AXIS_TICK} stroke={AXIS_STROKE} />
              <YAxis tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip formatter={dayTooltipFormatter} renderExtra={dayTotalRow} />} />
              <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} formatter={(v) => (v === 'gastos' ? 'Operativos' : 'Personal')} />
              <Bar dataKey="gastos" fill={EXP_COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="personal" fill={EMP_COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
};

export default GastosPanel;
