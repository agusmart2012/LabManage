import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { useData } from "@/context/DataContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import {
  WORK_TYPE_LABELS,
  STATUS_LABELS,
  type WorkType,
  type OrderStatus,
} from "@/types";
import { Euro, ClipboardList, Users, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/StatCard";

export function ReportsPage() {
  const { orders, invoices, clients, loading } = useData();

  const revenue = useMemo(
    () => invoices.filter((i) => i.status === "pagada").reduce((s, i) => s + i.total, 0),
    [invoices]
  );

  const orderValue = useMemo(
    () => orders.reduce((s, o) => s + o.price, 0),
    [orders]
  );

  const byType = useMemo(() => {
    return (Object.keys(WORK_TYPE_LABELS) as WorkType[])
      .map((type) => {
        const list = orders.filter((o) => o.work_type === type);
        return {
          name: WORK_TYPE_LABELS[type],
          ordenes: list.length,
          importe: list.reduce((s, o) => s + o.price, 0),
        };
      })
      .filter((d) => d.ordenes > 0);
  }, [orders]);

  const byStatus = useMemo(() => {
    return (Object.keys(STATUS_LABELS) as OrderStatus[])
      .map((status) => ({
        name: STATUS_LABELS[status],
        cantidad: orders.filter((o) => o.status === status).length,
      }))
      .filter((d) => d.cantidad > 0);
  }, [orders]);

  const byClient = useMemo(() => {
    return clients
      .map((c) => {
        const list = orders.filter((o) => o.client_id === c.id);
        return {
          name: c.name.length > 18 ? c.name.slice(0, 16) + "…" : c.name,
          fullName: c.name,
          ordenes: list.length,
          importe: list.reduce((s, o) => s + o.price, 0),
        };
      })
      .filter((d) => d.ordenes > 0)
      .sort((a, b) => b.importe - a.importe)
      .slice(0, 8);
  }, [clients, orders]);

  const monthly = useMemo(() => {
    const map = new Map<string, { ordenes: number; facturado: number }>();
    orders.forEach((o) => {
      const d = new Date(o.received_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const cur = map.get(key) ?? { ordenes: 0, facturado: 0 };
      cur.ordenes += 1;
      map.set(key, cur);
    });
    invoices
      .filter((i) => i.status === "pagada")
      .forEach((i) => {
        const d = new Date(i.issue_date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const cur = map.get(key) ?? { ordenes: 0, facturado: 0 };
        cur.facturado += i.total;
        map.set(key, cur);
      });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({ month, ...data }));
  }, [orders, invoices]);

  const avgTicket = orders.length ? orderValue / orders.length : 0;
  const deliveryRate =
    orders.length === 0
      ? 0
      : Math.round(
          (orders.filter((o) => o.status === "entregada").length / orders.length) * 100
        );

  if (loading) {
    return <p className="text-muted-foreground">Cargando reportes…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reportes</h1>
        <p className="text-muted-foreground">
          Indicadores de producción, clientes e ingresos
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Ingresos cobrados" value={formatCurrency(revenue)} icon={Euro} />
        <StatCard
          title="Valor en órdenes"
          value={formatCurrency(orderValue)}
          icon={TrendingUp}
        />
        <StatCard
          title="Ticket medio"
          value={formatCurrency(avgTicket)}
          icon={ClipboardList}
        />
        <StatCard
          title="Tasa de entrega"
          value={`${deliveryRate}%`}
          subtitle={`${clients.length} clientes activos`}
          icon={Users}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Producción e ingresos mensuales</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {monthly.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="ordenes"
                    name="Órdenes"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="facturado"
                    name="Facturado (€)"
                    stroke="#10b981"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Importe por tipo de trabajo</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {byType.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byType} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="importe" name="Importe" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top clientes por volumen</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {byClient.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byClient}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(v: number, name: string) =>
                      name === "importe" ? formatCurrency(v) : v
                    }
                  />
                  <Legend />
                  <Bar dataKey="ordenes" name="Órdenes" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pipeline por estado</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {byStatus.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byStatus}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="cantidad" name="Órdenes" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detalle por cliente</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="pb-3 font-medium">Cliente</th>
                <th className="pb-3 font-medium">Órdenes</th>
                <th className="pb-3 font-medium">Importe órdenes</th>
                <th className="pb-3 font-medium">Facturado cobrado</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => {
                const cOrders = orders.filter((o) => o.client_id === c.id);
                const cInvoices = invoices.filter(
                  (i) => i.client_id === c.id && i.status === "pagada"
                );
                return (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-3 font-medium">{c.name}</td>
                    <td className="py-3">{cOrders.length}</td>
                    <td className="py-3">
                      {formatCurrency(cOrders.reduce((s, o) => s + o.price, 0))}
                    </td>
                    <td className="py-3">
                      {formatCurrency(cInvoices.reduce((s, i) => s + i.total, 0))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
