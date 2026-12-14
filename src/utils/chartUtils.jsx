import { getThisWeek, getLast, getThisMonth } from '../hooks/useDashboardData';

// ── Date helpers ──────────────────────────────────────────────────────────────

export const isoWeekMonday = (dateStr) => {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  return monday.toISOString().split('T')[0];
};

/** Etiqueta "lun 15 dic" para el encabezado de un tooltip, a partir de 'YYYY-MM-DD'. */
export const fmtFullDate = (dateStr) => {
  const d = new Date(dateStr + 'T00:00:00');
  const label = d.toLocaleDateString('es-CR', { weekday: 'short', day: 'numeric', month: 'short' });
  return label.charAt(0).toUpperCase() + label.slice(1).replace('.', '');
};

/** Etiqueta "Semana del 15 dic" para el encabezado de un tooltip semanal. */
export const fmtWeekLabel = (mondayStr) => `Semana del ${fmtFullDate(mondayStr).split(' ').slice(1).join(' ')}`;

// ── Formatters ────────────────────────────────────────────────────────────────

export const fmtCRC = (v) => `₡${Number(v).toLocaleString()}`;

/** Monto + porcentaje del total, para tooltips de donas/pies ("₡12,000 (34%)"). */
export const fmtCRCWithPct = (value, total) => {
  const pct = total > 0 ? ((value / total) * 100).toFixed(0) : 0;
  return `${fmtCRC(value)} (${pct}%)`;
};

// ── Chart theme (tick/axis/grid colors legibles en claro y oscuro) ─────────────

export const AXIS_TICK = { fontSize: 11, fill: '#94a3b8' }; // slate-400
export const AXIS_STROKE = '#94a3b8';
export const GRID_STROKE = 'rgba(148, 163, 184, 0.25)'; // slate-400 @ 25%

// ── Donut label renderer (Recharts) ───────────────────────────────────────────

export const renderDonutLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={600}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

// ── Color palettes ────────────────────────────────────────────────────────────

export const EXP_COLOR = '#f97316';   // orange — gastos operativos
export const EMP_COLOR = '#6366f1';   // violet — personal
export const ING_COLOR = '#10b981';   // green  — ingresos
export const BAL_COLOR = '#3b82f6';   // blue   — balance

export const CATEGORY_COLORS = [
  '#f97316', '#6366f1', '#14b8a6', '#f59e0b',
  '#a855f7', '#3b82f6', '#10b981', '#64748b',
];

export const TYPE_PIE_COLORS  = ['#6366f1', '#3b82f6', '#f59e0b'];
export const STATUS_PIE_COLORS = ['#f59e0b', '#10b981', '#ef4444']; // Pendiente, Pagado, Cancelado

// ── Payment status label ──────────────────────────────────────────────────────
// Single source of truth for the Spanish label of each payment status, used
// both for display (badges, dropdowns) and for user-facing confirmation/error
// messages so they say "Pagado", not the raw 'paid' DB value.
export const PAYMENT_STATUS_LABEL = { pending: 'Pendiente', paid: 'Pagado', cancelled: 'Cancelado' };
export const PAYMENT_TYPE_LABEL = {
  monthly: 'Mensual',
  weekly: 'Semanal',
  express: 'Express',
  combo: 'Combo',
  bulk: 'Venta masiva',
  other: 'Otro',
};
export const CLIENT_BAR_COLORS = [
  '#10b981', '#3b82f6', '#6366f1', '#f59e0b',
  '#f97316', '#a855f7', '#14b8a6', '#64748b',
];

// ── Chart date presets ────────────────────────────────────────────────────────

export const CHART_PRESETS = [
  { label: 'Esta semana',    fn: getThisWeek },
  { label: 'Últimos 7 días', fn: () => getLast(7) },
  { label: 'Este mes',       fn: getThisMonth },
  { label: 'Últimos 30 días',fn: () => getLast(30) },
];

// ── Income stats builder ──────────────────────────────────────────────────────
// Single source of truth for the income aggregations shown in the "Ingresos"
// tab (Estadísticas) and the "Estadísticas" tab of Pagos. Only payments with
// status 'paid' represent money actually received, so only those count in
// the real-income buckets (day/type/client/week/total). 'pending' (not yet
// collected) and 'cancelled' (voided) are tracked separately for visibility
// but excluded from the totals/charts.
export const buildIncomeStats = (payments, dateRange) => {
  const dayMap = {};
  for (
    let d = new Date(dateRange.from + 'T00:00:00');
    d <= new Date(dateRange.to + 'T00:00:00');
    d.setDate(d.getDate() + 1)
  ) {
    dayMap[d.toISOString().split('T')[0]] = 0;
  }

  const typeMap = { monthly: 0, weekly: 0, express: 0, combo: 0, bulk: 0, other: 0 };
  const statusMap = { pending: 0, paid: 0, cancelled: 0 };
  const clientMap = {};
  const weekMap = {};

  payments.forEach((p) => {
    const amt = p.amount || 0;
    if (p.status in statusMap) statusMap[p.status] += amt;
    if (p.status !== 'paid') return; // only collected money counts in the buckets below

    if (p.payment_date in dayMap) dayMap[p.payment_date] += amt;
    if (p.payment_type in typeMap) typeMap[p.payment_type] += amt;
    const name = p.clients?.name || (p.client_id ? `Cliente ${p.client_id}` : 'Ingreso manual');
    clientMap[name] = (clientMap[name] || 0) + amt;
    const wk = isoWeekMonday(p.payment_date);
    weekMap[wk] = (weekMap[wk] || 0) + amt;
  });

  let running = 0;
  const incomeByDay = Object.entries(dayMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, total]) => {
      running += total;
      return { date: date.slice(5).replace('-', '/'), fullDate: fmtFullDate(date), total, acumulado: running };
    });

  const incomeByType = [
    { name: 'Mensual', value: typeMap.monthly },
    { name: 'Semanal', value: typeMap.weekly },
    { name: 'Express', value: typeMap.express },
    { name: 'Combo', value: typeMap.combo },
    { name: 'Venta masiva', value: typeMap.bulk },
    { name: 'Otro', value: typeMap.other },
  ].filter((x) => x.value > 0);

  const incomeByStatus = [
    { name: 'Pendiente', value: statusMap.pending },
    { name: 'Pagado', value: statusMap.paid },
    { name: 'Cancelado', value: statusMap.cancelled },
  ].filter((x) => x.value > 0);

  const topClients = Object.entries(clientMap)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  const weeklyData = Object.entries(weekMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, total]) => ({ semana: date.slice(5).replace('-', '/'), fullDate: fmtWeekLabel(date), total }));

  const pendingChart = statusMap.pending;
  const paidChart = statusMap.paid;
  const cancelledChart = statusMap.cancelled;
  const totalChart = paidChart; // real income received in the period
  const paymentCount = payments.filter((p) => p.status === 'paid').length;

  return {
    incomeByDay, incomeByType, incomeByStatus, topClients, weeklyData,
    totalChart, pendingChart, paidChart, cancelledChart, paymentCount,
  };
};
