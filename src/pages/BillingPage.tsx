import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useData } from "@/context/DataContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { INVOICE_STATUS_LABELS, type InvoiceStatus } from "@/types";

const STATUS_VARIANT: Record<
  InvoiceStatus,
  "default" | "secondary" | "success" | "warning" | "destructive" | "outline"
> = {
  borrador: "secondary",
  emitida: "default",
  pagada: "success",
  vencida: "destructive",
  anulada: "outline",
};

const emptyForm = {
  client_id: "",
  status: "borrador" as InvoiceStatus,
  issue_date: new Date().toISOString().slice(0, 10),
  due_date: "",
  subtotal: "",
  tax_rate: "21",
  notes: "",
};

export function BillingPage() {
  const { invoices, clients, addInvoice, updateInvoice, loading } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const clientMap = useMemo(
    () => Object.fromEntries(clients.map((c) => [c.id, c])),
    [clients]
  );

  const filtered = invoices.filter((inv) => {
    const q = search.toLowerCase();
    const clientName = clientMap[inv.client_id]?.name ?? "";
    const matchSearch =
      !q ||
      inv.invoice_number.toLowerCase().includes(q) ||
      clientName.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totals = useMemo(() => {
    const pagado = invoices
      .filter((i) => i.status === "pagada")
      .reduce((s, i) => s + i.total, 0);
    const pendiente = invoices
      .filter((i) => ["emitida", "vencida"].includes(i.status))
      .reduce((s, i) => s + i.total, 0);
    return { pagado, pendiente };
  }, [invoices]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const subtotal = Number(form.subtotal) || 0;
    const tax_rate = Number(form.tax_rate) || 21;
    const tax_amount = Math.round(subtotal * (tax_rate / 100) * 100) / 100;
    const total = Math.round((subtotal + tax_amount) * 100) / 100;

    setSaving(true);
    await addInvoice({
      client_id: form.client_id,
      status: form.status,
      issue_date: form.issue_date,
      due_date: form.due_date || null,
      subtotal,
      tax_rate,
      tax_amount,
      total,
      notes: form.notes || null,
      paid_at: form.status === "pagada" ? new Date().toISOString() : null,
    });
    setForm(emptyForm);
    setShowForm(false);
    setSaving(false);
  };

  const markPaid = async (id: string) => {
    await updateInvoice(id, {
      status: "pagada",
      paid_at: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Facturación</h1>
          <p className="text-muted-foreground">
            Emisión y seguimiento de cobros
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" />
          Nueva factura
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Cobrado</p>
            <p className="text-2xl font-bold text-emerald-700">
              {formatCurrency(totals.pagado)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Pendiente de cobro</p>
            <p className="text-2xl font-bold text-amber-700">
              {formatCurrency(totals.pendiente)}
            </p>
          </CardContent>
        </Card>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nueva factura</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label>Cliente *</Label>
                <Select
                  value={form.client_id}
                  onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                  required
                >
                  <option value="">Seleccionar…</option>
                  {clients.filter((c) => c.active).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Fecha emisión</Label>
                <Input
                  type="date"
                  value={form.issue_date}
                  onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Vencimiento</Label>
                <Input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Base imponible (€)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.subtotal}
                  onChange={(e) => setForm({ ...form, subtotal: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>IVA (%)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.tax_rate}
                  onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Estado</Label>
                <Select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as InvoiceStatus })
                  }
                >
                  {(Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {INVOICE_STATUS_LABELS[s]}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                <Label>Notas</Label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                <Button type="submit" disabled={saving}>
                  {saving ? "Guardando…" : "Crear factura"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar factura o cliente…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-48"
        >
          <option value="all">Todos los estados</option>
          {(Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[]).map((s) => (
            <option key={s} value={s}>
              {INVOICE_STATUS_LABELS[s]}
            </option>
          ))}
        </Select>
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {loading ? (
            <p className="p-6 text-muted-foreground">Cargando…</p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-muted-foreground">No hay facturas</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Nº</th>
                  <th className="px-4 py-3 font-medium">Cliente</th>
                  <th className="px-4 py-3 font-medium">Emisión</th>
                  <th className="px-4 py-3 font-medium">Vencimiento</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => (
                  <tr key={inv.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">{inv.invoice_number}</td>
                    <td className="px-4 py-3">
                      {clientMap[inv.client_id]?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(inv.issue_date)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {inv.due_date ? formatDate(inv.due_date) : "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {formatCurrency(inv.total)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_VARIANT[inv.status]}>
                        {INVOICE_STATUS_LABELS[inv.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {["emitida", "vencida"].includes(inv.status) && (
                        <Button size="sm" variant="outline" onClick={() => markPaid(inv.id)}>
                          Marcar pagada
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
