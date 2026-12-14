import { useMemo } from 'react';
import { DollarSign, Users, TrendingDown, Hash } from 'lucide-react';
import {
  BarChart, Bar, PieChart, Pie, Cell, Legend,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

import ChartCard from '../ChartCard';
import ChartTooltip from '../ChartTooltip';
import StatCard from './StatCard';
import {
  isoWeekMonday, fmtCRC, fmtWeekLabel, EMP_COLOR, CATEGORY_COLORS,
  AXIS_TICK, AXIS_STROKE, GRID_STROKE,
} from '../../utils/chartUtils';

const NET_COLOR = '#22c55e';
const DED_COLOR = '#ef4444';

// bruto y neto no son sumables (neto = bruto - deducciones), así que el
// tooltip muestra la deducción implícita en vez de un "total" engañoso.
const deductionRow = (payload) => {
  const bruto = payload.find((p) => p.dataKey === 'bruto')?.value ?? 0;
  const neto = payload.find((p) => p.dataKey === 'neto')?.value ?? 0;
  return { label: 'Deducción', value: fmtCRC(bruto - neto) };
};

const PlanillaPanel = ({ empCosts, dateRange, loading }) => {
  const periodLabel = `${dateRange.from} → ${dateRange.to}`;

  const { totalBruto, totalDeductions, totalNeto, byEmployee, byWeek, byType, dedByDesc } =
    useMemo(() => {
      const empMap = {};
      const weekMap = {};
      const typeCount = { hours: 0, days: 0 };
      const dedDescMap = {};

      let totalBruto = 0;
      let totalDeductions = 0;

      empCosts.forEach((e) => {
        const gross = Number(e.Amount) || 0;
        const ded = (e.emp_cost_deductions ?? []).reduce(
          (s, d) => s + (Number(d.amount) || 0),
          0
        );
        const net = gross - ded;

        totalBruto += gross;
        totalDeductions += ded;

        if (!empMap[e.Name]) empMap[e.Name] = { bruto: 0, neto: 0 };
        empMap[e.Name].bruto += gross;
        empMap[e.Name].neto += net;

        const wk = isoWeekMonday(e.WorkDate);
        if (!weekMap[wk]) weekMap[wk] = { bruto: 0, neto: 0 };
        weekMap[wk].bruto += gross;
        weekMap[wk].neto += net;

        const type = e.payment_type ?? 'hours';
        typeCount[type] = (typeCount[type] || 0) + 1;

        (e.emp_cost_deductions ?? []).forEach((d) => {
          dedDescMap[d.description] = (dedDescMap[d.description] || 0) + (Number(d.amount) || 0);
        });
      });

      const byEmployee = Object.entries(empMap)
        .map(([name, { bruto, neto }]) => ({ name, bruto, neto }))
        .sort((a, b) => b.bruto - a.bruto);

      const byWeek = Object.entries(weekMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, { bruto, neto }]) => ({
          semana: date.slice(5).replace('-', '/'),
          fullDate: fmtWeekLabel(date),
          bruto,
          neto,
        }));

      const byType = [
        { name: 'Por horas', value: typeCount.hours },
        { name: 'Por días', value: typeCount.days },
      ].filter((t) => t.value > 0);

      const dedByDesc = Object.entries(dedDescMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

      return {
        totalBruto,
        totalDeductions,
        totalNeto: totalBruto - totalDeductions,
        byEmployee,
        byWeek,
        byType,
        dedByDesc,
      };
    }, [empCosts]);

  const byTypeTotal = byType.reduce((s, t) => s + t.value, 0);
  const dedTotal = dedByDesc.reduce((s, d) => s + d.value, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          icon={<DollarSign size={14} />}
          label="Total Bruto"
          value={fmtCRC(totalBruto)}
          sub={`${empCosts.length} registros`}
          accent="text-indigo-600"
          bg="bg-indigo-50"
          iconColor="text-indigo-600"
          info="Suma del monto bruto de planilla antes de restar deducciones."
        />
        <StatCard
          loading={loading}
          icon={<TrendingDown size={14} />}
          label="Total Deducciones"
          value={fmtCRC(totalDeductions)}
          sub={periodLabel}
          accent="text-red-500"
          bg="bg-red-50"
          iconColor="text-red-500"
          info="Suma de deducciones aplicadas (CCSS, adelantos, etc.) en el período."
        />
        <StatCard
          loading={loading}
          icon={<Users size={14} />}
          label="Neto a Pagar"
          value={fmtCRC(totalNeto)}
          sub={periodLabel}
          accent="text-green-600"
          bg="bg-green-50"
          iconColor="text-green-600"
          info="Total Bruto − Total Deducciones: lo que realmente se le paga al personal."
        />
        <StatCard
          loading={loading}
          icon={<Hash size={14} />}
          label="Pagos registrados"
          value={empCosts.length.toString()}
          sub="En el período"
          accent="text-slate-700"
          bg="bg-slate-100"
          iconColor="text-slate-500"
          info="Cantidad de registros de planilla (empCost) en el período, no de empleados distintos."
        />
      </div>

      {byEmployee.length > 0 && (
        <ChartCard title="Pagos por empleado" loading={loading}>
          <ResponsiveContainer width="100%" height={Math.max(180, byEmployee.length * 44)}>
            <BarChart
              layout="vertical"
              data={byEmployee}
              margin={{ top: 4, right: 24, left: 8, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
              <XAxis
                type="number"
                tick={AXIS_TICK}
                stroke={AXIS_STROKE}
                tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={AXIS_TICK}
                stroke={AXIS_STROKE}
              />
              <Tooltip content={<ChartTooltip
                formatter={(v, n) => [fmtCRC(v), n === 'bruto' ? 'Bruto' : 'Neto']}
                renderExtra={deductionRow}
              />} />
              <Legend
                iconType="square"
                iconSize={10}
                wrapperStyle={{ fontSize: 12 }}
                formatter={(v) => (v === 'bruto' ? 'Bruto' : 'Neto')}
              />
              <Bar dataKey="bruto" fill={EMP_COLOR} radius={[0, 4, 4, 0]} maxBarSize={22} />
              <Bar dataKey="neto" fill={NET_COLOR} radius={[0, 4, 4, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {byWeek.length > 0 && (
        <ChartCard title="Pagos por semana" loading={loading}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byWeek} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
              <XAxis dataKey="semana" tick={AXIS_TICK} stroke={AXIS_STROKE} />
              <YAxis
                tick={AXIS_TICK}
                stroke={AXIS_STROKE}
                tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip content={<ChartTooltip
                formatter={(v, n) => [fmtCRC(v), n === 'bruto' ? 'Bruto' : 'Neto']}
                renderExtra={deductionRow}
              />} />
              <Legend
                iconType="square"
                iconSize={10}
                wrapperStyle={{ fontSize: 12 }}
                formatter={(v) => (v === 'bruto' ? 'Bruto' : 'Neto')}
              />
              <Bar dataKey="bruto" fill={EMP_COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar dataKey="neto" fill={NET_COLOR} radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {byType.length > 0 && (
          <ChartCard title="Tipos de pago" sub="Cantidad de registros" loading={loading}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={byType}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={85}
                  dataKey="value"
                  labelLine={false}
                >
                  {byType.map((_, i) => (
                    <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip
                  formatter={(v, n) => [`${v} pagos (${byTypeTotal > 0 ? ((v / byTypeTotal) * 100).toFixed(0) : 0}%)`, n]}
                />} />
                <Legend
                  iconType="circle"
                  iconSize={9}
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {dedByDesc.length > 0 && (
          <ChartCard title="Deducciones por tipo" loading={loading}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                layout="vertical"
                data={dedByDesc}
                margin={{ top: 0, right: 24, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis
                  type="number"
                  tick={AXIS_TICK}
                  stroke={AXIS_STROKE}
                  tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={AXIS_TICK}
                  stroke={AXIS_STROKE}
                />
                <Tooltip content={<ChartTooltip
                  formatter={(v) => [`${fmtCRC(v)} (${dedTotal > 0 ? ((v / dedTotal) * 100).toFixed(0) : 0}%)`, 'Total']}
                />} />
                <Bar dataKey="value" fill={DED_COLOR} radius={[0, 4, 4, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>
    </div>
  );
};

export default PlanillaPanel;
