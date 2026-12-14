import { useMemo } from 'react';
import { DollarSign, TrendingDown, Clock } from 'lucide-react';
import {
  BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

import ChartCard from '../ChartCard';
import ChartTooltip from '../ChartTooltip';
import StatCard from './StatCard';
import {
  fmtCRC, fmtCRCWithPct, renderDonutLabel, buildIncomeStats,
  ING_COLOR, TYPE_PIE_COLORS, STATUS_PIE_COLORS, CLIENT_BAR_COLORS,
  AXIS_TICK, AXIS_STROKE, GRID_STROKE,
} from '../../utils/chartUtils';

const IngresosPanel = ({ payments, dateRange, loading }) => {
  const {
    incomeByDay, incomeByType, incomeByStatus, topClients, weeklyData,
    totalChart, pendingChart, cancelledChart, paymentCount,
  } = useMemo(() => buildIncomeStats(payments, dateRange), [payments, dateRange]);

  const grandTotal = totalChart + pendingChart + cancelledChart;
  const typeTotal = incomeByType.reduce((s, t) => s + t.value, 0);
  const statusTotal = incomeByStatus.reduce((s, t) => s + t.value, 0);
  const clientsTotal = topClients.reduce((s, c) => s + c.total, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard loading={loading} icon={<DollarSign size={14} />}   label="Pagado en el período" value={fmtCRC(totalChart)}     sub={`${paymentCount} pago${paymentCount !== 1 ? 's' : ''} cobrado${paymentCount !== 1 ? 's' : ''}`} accent="text-emerald-600"  bg="bg-emerald-50" iconColor="text-emerald-600" info="Solo pagos con estado Pagado — dinero que ya entró. Es la cifra de ingreso real del período." />
        <StatCard loading={loading} icon={<Clock size={14} />}        label="Pendientes"           value={fmtCRC(pendingChart)}   sub={grandTotal > 0 ? `${((pendingChart / grandTotal) * 100).toFixed(0)}% del total` : '—'}   accent="text-amber-500"  bg="bg-amber-50"  iconColor="text-amber-500" info="Pagos con estado Pendiente. Aún no se han cobrado, así que no cuentan como ingreso real." />
        <StatCard loading={loading} icon={<TrendingDown size={14} />} label="Cancelados"           value={fmtCRC(cancelledChart)} sub={grandTotal > 0 ? `${((cancelledChart / grandTotal) * 100).toFixed(0)}% del total` : '—'}  accent="text-red-500"    bg="bg-red-50"    iconColor="text-red-500" info="Pagos anulados en el período. No cuentan como ingreso." />
        <StatCard loading={loading} icon={<DollarSign size={14} />}   label="Total registrado"     value={fmtCRC(grandTotal)}     sub={`${payments.length} pago${payments.length !== 1 ? 's' : ''} en total`} accent="text-slate-800" bg="bg-slate-100" iconColor="text-slate-600" info="Pagado + Pendiente + Cancelado: todos los pagos del período sin importar su estado." />
      </div>

      <ChartCard title="Ingresos por día" loading={loading}>
        {incomeByDay.every((d) => d.total === 0) ? (
          <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin ingresos en el período</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={incomeByDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="date" tick={AXIS_TICK} interval={Math.max(0, Math.floor(incomeByDay.length / 10) - 1)} stroke={AXIS_STROKE} />
              <YAxis tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip formatter={(v) => [fmtCRC(v), 'Ingresos']} />} />
              <Bar dataKey="total" fill={ING_COLOR} radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <ChartCard title="Flujo acumulado de ingresos" loading={loading}>
        {incomeByDay.every((d) => d.acumulado === 0) ? (
          <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin ingresos en el período</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={incomeByDay} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="sGradIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={ING_COLOR} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={ING_COLOR} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="date" tick={AXIS_TICK} interval={Math.max(0, Math.floor(incomeByDay.length / 10) - 1)} stroke={AXIS_STROKE} />
              <YAxis tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip formatter={(v) => [fmtCRC(v), 'Acumulado']} />} />
              <Area type="monotone" dataKey="acumulado" stroke={ING_COLOR} strokeWidth={2.5} fill="url(#sGradIncome)" dot={false} activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Ingresos por tipo de pago" loading={loading}>
          {incomeByType.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin datos</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={incomeByType} cx="50%" cy="45%" innerRadius={65} outerRadius={95} dataKey="value" labelLine={false} label={renderDonutLabel}>
                  {incomeByType.map((_, i) => <Cell key={i} fill={TYPE_PIE_COLORS[i % TYPE_PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip formatter={(v, n) => [fmtCRCWithPct(v, typeTotal), n]} />} />
                <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Estado de pagos" loading={loading}>
          {incomeByStatus.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin datos</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={incomeByStatus} cx="50%" cy="45%" innerRadius={65} outerRadius={95} dataKey="value" labelLine={false} label={renderDonutLabel}>
                  {incomeByStatus.map((_, i) => <Cell key={i} fill={STATUS_PIE_COLORS[i % STATUS_PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip formatter={(v, n) => [fmtCRCWithPct(v, statusTotal), n]} />} />
                <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Top clientes por ingreso" loading={loading}>
        {topClients.length === 0 ? (
          <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin datos</p>
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(200, topClients.length * 42)}>
            <BarChart layout="vertical" data={topClients} margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
              <XAxis type="number" tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" width={140} tick={AXIS_TICK} stroke={AXIS_STROKE} />
              <Tooltip content={<ChartTooltip formatter={(v) => [fmtCRCWithPct(v, clientsTotal), 'Ingresos']} />} />
              <Bar dataKey="total" radius={[0, 4, 4, 0]} maxBarSize={24}>
                {topClients.map((_, i) => <Cell key={i} fill={CLIENT_BAR_COLORS[i % CLIENT_BAR_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      {weeklyData.length > 1 && (
        <ChartCard title="Comparativa semanal" sub="Ingresos totales por semana" loading={loading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="semana" tick={AXIS_TICK} stroke={AXIS_STROKE} />
              <YAxis tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={<ChartTooltip formatter={(v) => [fmtCRC(v), 'Ingresos']} />} />
              <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
};

export default IngresosPanel;
