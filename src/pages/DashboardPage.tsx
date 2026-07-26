import {
  ClipboardList,
  AlertTriangle,
  Package,
  Euro,
  Clock,
  CheckCircle2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useData } from "@/context/DataContext";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  STATUS_LABELS,
  WORK_TYPE_LABELS,
  type OrderStatus,
  type WorkType,
} from "@/types";

const PIE_COLORS = ["#0ea5e9", "#8b5cf6", "#3b82f6", "#f59e0b", "#10b981", "#14b8a6", "#ef4444"];

export function DashboardPage() {
  const { orders, materials, invoices, clients, loading } = useData();

  if (loading) {
    return <p className="text-muted-foreground">Cargando dashboard…</p>;
  }

  const activeStatuses: OrderStatus[] = [
    "recibida",
    "en_diseno",
    "en_proceso",
    "control_calidad",
    "lista",
  ];
  const activeOrders = orders.filter((o) => activeStatuses.includes(o.status));
  const urgentOrders = activeOrders.filter((o) => o.priority === "urgente");
  const lowStock = materials.filter((m) => m.active && m.stock_qty <= m.min_stock);
  const pendingInvoices = invoices.filter((i) =>
    ["emitida", "vencida"].includes(i.status)
  );
  const pendingAmount = pendingInvoices.reduce((s, i) => s + i.total, 0);
  const deliveredThisMonth = orders.filter((o) => {
    if (!o.delivered_at) return false;
    const d = new Date(o.delivered_at);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const statusChart = Object.entries(STATUS_LABELS)
    .filter(([k]) => k !== "cancelada")
    .map(([status, label]) => ({
      name: label,
      value: orders.filter((o) => o.status === status).length,
    }))
    .filter((d) => d.value > 0);

  const typeChart = (Object.keys(WORK_TYPE_LABELS) as WorkType[]).map((type) => ({
    name: WORK_TYPE_LABELS[type],
    cantidad: orders.filter((o) => o.work_type === type).length,
  })).filter((d) => d.cantidad > 0);

  const clientMap = Object.fromEntries(clients.map((c) => [c.id, c]));
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 6);

  const dueSoon = activeOrders
    .filter((o) => o.due_date)
    .filter((o) => {
      const due = new Date(o.due_date!);
      const now = new Date();
      const diff = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return diff <= 3;
    })
    .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Resumen del laboratorio en tiempo real
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Órdenes activas"
          value={activeOrders.length}
          subtitle={`${urgentOrders.length} urgentes`}
          icon={ClipboardList}
        />
        <StatCard
          title="Entregadas este mes"
          value={deliveredThisMonth.length}
          icon={CheckCircle2}
        />
        <StatCard
          title="Stock bajo"
          value={lowStock.length}
          subtitle="materiales a reponer"
          icon={Package}
        />
        <StatCard
          title="Por cobrar"
          value={formatCurrency(pendingAmount)}
          subtitle={`${pendingInvoices.length} facturas`}
          icon={Euro}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Órdenes por tipo de trabajo</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {typeChart.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeChart}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="cantidad" fill="hsl(199 89% 38%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Distribución por estado</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {statusChart.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {statusChart.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Clock className="h-4 w-4 text-amber-600" />
            <CardTitle className="text-base">Entregas próximas / vencidas</CardTitle>
          </CardHeader>
          <CardContent>
            {dueSoon.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ninguna entrega crítica</p>
            ) : (
              <ul className="space-y-3">
                {dueSoon.map((o) => (
                  <li
                    key={o.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">{o.order_number}</p>
                      <p className="text-sm text-muted-foreground">
                        {o.patient_name} · {clientMap[o.client_id]?.name ?? "—"}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={o.status} />
                      <p className="mt-1 text-xs text-muted-foreground">
                        {o.due_date ? formatDate(o.due_date) : "—"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <CardTitle className="text-base">Materiales con stock bajo</CardTitle>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">Stock en niveles normales</p>
            ) : (
              <ul className="space-y-3">
                {lowStock.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">{m.name}</p>
                      <p className="text-sm text-muted-foreground">{m.sku ?? "Sin SKU"}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="font-semibold text-amber-700">
                        {m.stock_qty} {m.unit}
                      </p>
                      <p className="text-xs text-muted-foreground">mín. {m.min_stock}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Actividad reciente</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="pb-3 font-medium">Nº orden</th>
                <th className="pb-3 font-medium">Paciente</th>
                <th className="pb-3 font-medium">Tipo</th>
                <th className="pb-3 font-medium">Estado</th>
                <th className="pb-3 font-medium">Entrega</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.id} className="border-b last:border-0">
                  <td className="py-3 font-medium">{o.order_number}</td>
                  <td className="py-3">{o.patient_name}</td>
                  <td className="py-3">{WORK_TYPE_LABELS[o.work_type]}</td>
                  <td className="py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="py-3 text-muted-foreground">
                    {o.due_date ? formatDate(o.due_date) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
