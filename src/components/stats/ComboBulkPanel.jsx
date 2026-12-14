import { useEffect, useMemo, useState } from 'react';
import { ShoppingBag, Hash, TrendingUp, Boxes, Percent } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

import { useApp } from '../../context/AppContext';
import ChartCard from '../ChartCard';
import ChartTooltip from '../ChartTooltip';
import StatCard from './StatCard';
import { isoWeekMonday, fmtCRC, fmtWeekLabel, CATEGORY_COLORS, AXIS_TICK, AXIS_STROKE, GRID_STROKE } from '../../utils/chartUtils';
import { aggregateComboSelections } from '../comboUtils';
import { summarizeBatch } from '../bulkSalesUtils';

const COMBO_ORDER_SELECT = `
  id_combo_order, delivery_date, price, status,
  combo_order_selections ( combo_item_id, category, combo_items ( name, category, portion_size_g ) )
`;

const BULK_BATCH_SELECT = `
  id_bulk_sale_batch, batch_date, quantity_cooked,
  bulk_dishes ( name ),
  bulk_sale_entries ( quantity, amount )
`;

// Desglose de ingresos que hoy solo aparecen mezclados en el pie genérico de
// "Ingresos por tipo" de IngresosPanel.jsx (payment_type='combo'/'bulk').
// `payments` ya viene filtrado por dateRange desde Estadisticas.jsx
// (usePaymentStatistics) — el detalle de pedidos/lotes es un fetch propio,
// no está en `payments`.
const ComboBulkPanel = ({ payments, dateRange, loading }) => {
  const { supabase } = useApp();
  const [comboOrders, setComboOrders] = useState([]);
  const [bulkBatches, setBulkBatches] = useState([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setFetching(true);
      const [{ data: orders, error: ordersError }, { data: batches, error: batchesError }] =
        await Promise.all([
          supabase
            .schema('operations')
            .from('combo_orders')
            .select(COMBO_ORDER_SELECT)
            .gte('delivery_date', dateRange.from)
            .lte('delivery_date', dateRange.to),
          supabase
            .schema('operations')
            .from('bulk_sale_batches')
            .select(BULK_BATCH_SELECT)
            .gte('batch_date', dateRange.from)
            .lte('batch_date', dateRange.to),
        ]);
      if (cancelled) return;
      if (ordersError) console.error(ordersError);
      if (batchesError) console.error(batchesError);
      setComboOrders(orders ?? []);
      setBulkBatches(batches ?? []);
      setFetching(false);
    };
    run();
    return () => { cancelled = true; };
  }, [supabase, dateRange.from, dateRange.to]);

  const isLoading = loading || fetching;
  const periodLabel = `${dateRange.from} → ${dateRange.to}`;

  const comboPayments = useMemo(
    () => (payments ?? []).filter((p) => p.payment_type === 'combo' && p.status === 'paid'),
    [payments]
  );
  const bulkPayments = useMemo(
    () => (payments ?? []).filter((p) => p.payment_type === 'bulk' && p.status === 'paid'),
    [payments]
  );

  const comboTotal = comboPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const comboOrderCount = comboOrders.length;
  // El promedio usa el precio de los propios pedidos (filtrados por delivery_date,
  // igual que comboOrderCount) en vez de comboTotal (filtrado por payment_date) —
  // mezclar ambos daba un "promedio" que no correspondía a los pedidos contados.
  const comboOrdersValue = comboOrders.reduce((s, o) => s + (Number(o.price) || 0), 0);
  const comboAvg = comboOrderCount > 0 ? comboOrdersValue / comboOrderCount : 0;

  const comboWeeklyData = useMemo(() => {
    const weekMap = {};
    comboPayments.forEach((p) => {
      const wk = isoWeekMonday(p.payment_date);
      weekMap[wk] = (weekMap[wk] || 0) + (p.amount || 0);
    });
    return Object.entries(weekMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ semana: date.slice(5).replace('-', '/'), fullDate: fmtWeekLabel(date), total }));
  }, [comboPayments]);

  const comboTopItems = useMemo(
    () =>
      aggregateComboSelections(comboOrders)
        .slice(0, 8)
        .map((row) => ({ name: row.name, value: row.count })),
    [comboOrders]
  );

  const bulkTotal = bulkPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const bulkBatchCount = bulkBatches.length;

  const { totalCooked, totalSold } = useMemo(() => {
    let cooked = 0;
    let sold = 0;
    bulkBatches.forEach((b) => {
      const { quantitySold } = summarizeBatch(b);
      cooked += Number(b.quantity_cooked || 0);
      sold += quantitySold;
    });
    return { totalCooked: cooked, totalSold: sold };
  }, [bulkBatches]);
  const utilizationPct = totalCooked > 0 ? Math.round((totalSold / totalCooked) * 100) : 0;

  const bulkByDish = useMemo(() => {
    const dishMap = {};
    bulkBatches.forEach((b) => {
      const name = b.bulk_dishes?.name ?? 'Sin nombre';
      const { totalIncome } = summarizeBatch(b);
      dishMap[name] = (dishMap[name] || 0) + totalIncome;
    });
    return Object.entries(dishMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [bulkBatches]);
  const bulkByDishTotal = bulkByDish.reduce((s, d) => s + d.value, 0);

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">Combos</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <StatCard loading={isLoading} icon={<ShoppingBag size={14} />} label="Vendido (combos)" value={fmtCRC(comboTotal)} sub={periodLabel} accent="text-violet-600" bg="bg-violet-50" iconColor="text-violet-600" info="Pagos de combo con estado Pagado, por fecha de pago." />
          <StatCard loading={isLoading} icon={<Hash size={14} />} label="Pedidos de combo" value={comboOrderCount.toLocaleString()} sub={periodLabel} accent="text-slate-800" bg="bg-slate-100" iconColor="text-slate-600" info="Pedidos de combo por fecha de entrega (no de pago), sin importar su estado." />
          <StatCard loading={isLoading} icon={<TrendingUp size={14} />} label="Precio promedio" value={fmtCRC(comboAvg)} sub="por pedido" accent="text-slate-800" bg="bg-slate-100" iconColor="text-slate-600" info="Precio de los pedidos del período entre la cantidad de pedidos — ambos por fecha de entrega." />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard title="Ingresos de combos por semana" loading={isLoading}>
            {comboWeeklyData.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin ingresos de combos en el período</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={comboWeeklyData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                  <XAxis dataKey="semana" tick={AXIS_TICK} stroke={AXIS_STROKE} />
                  <YAxis tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<ChartTooltip formatter={(v) => [fmtCRC(v), 'Vendido']} />} />
                  <Bar dataKey="total" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          <ChartCard title="Ítems más elegidos en combos" loading={isLoading}>
            {comboTopItems.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin selecciones en el período</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart layout="vertical" data={comboTopItems} margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                  <XAxis type="number" tick={AXIS_TICK} stroke={AXIS_STROKE} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={120} tick={AXIS_TICK} stroke={AXIS_STROKE} />
                  <Tooltip content={<ChartTooltip formatter={(v) => [`${v} veces`, 'Elegido']} />} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={20}>
                    {comboTopItems.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">Ventas Masivas</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <StatCard loading={isLoading} icon={<Boxes size={14} />} label="Vendido (ventas masivas)" value={fmtCRC(bulkTotal)} sub={periodLabel} accent="text-teal-600" bg="bg-teal-50" iconColor="text-teal-600" info="Pagos de venta masiva con estado Pagado, por fecha de pago." />
          <StatCard loading={isLoading} icon={<Hash size={14} />} label="Lotes cocinados" value={bulkBatchCount.toLocaleString()} sub={periodLabel} accent="text-slate-800" bg="bg-slate-100" iconColor="text-slate-600" info="Cantidad de lotes de producción con fecha de cocción en el período." />
          <StatCard loading={isLoading} icon={<Percent size={14} />} label="Aprovechamiento" value={`${utilizationPct}%`} sub="vendido / cocinado" accent="text-slate-800" bg="bg-slate-100" iconColor="text-slate-600" info="Porcentaje de las unidades cocinadas que efectivamente se vendieron (no de dinero)." />
        </div>

        <ChartCard title="Ingresos de ventas masivas por plato" loading={isLoading}>
          {bulkByDish.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">Sin ventas masivas en el período</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart layout="vertical" data={bulkByDish} margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} stroke={AXIS_STROKE} tickFormatter={(v) => `₡${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" width={120} tick={AXIS_TICK} stroke={AXIS_STROKE} />
                <Tooltip content={<ChartTooltip formatter={(v) => [`${fmtCRC(v)} (${bulkByDishTotal > 0 ? ((v / bulkByDishTotal) * 100).toFixed(0) : 0}%)`, 'Vendido']} />} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {bulkByDish.map((_, i) => (
                    <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
};

export default ComboBulkPanel;
