import { useMemo, useState } from "react";
import { Plus, Search, AlertTriangle } from "lucide-react";
import { useData } from "@/context/DataContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { MATERIAL_CATEGORY_LABELS, type MaterialCategory } from "@/types";

const CATEGORIES = Object.keys(MATERIAL_CATEGORY_LABELS) as MaterialCategory[];

const emptyForm = {
  name: "",
  sku: "",
  category: "consumible" as MaterialCategory,
  unit: "ud",
  stock_qty: "",
  min_stock: "",
  unit_cost: "",
  supplier: "",
  notes: "",
};

export function InventoryPage() {
  const { materials, addMaterial, updateMaterial, loading } = useData();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.sku ?? "").toLowerCase().includes(q) ||
        (m.supplier ?? "").toLowerCase().includes(q);
      const matchCat = categoryFilter === "all" || m.category === categoryFilter;
      return matchSearch && matchCat && m.active;
    });
  }, [materials, search, categoryFilter]);

  const lowStockCount = materials.filter(
    (m) => m.active && m.stock_qty <= m.min_stock
  ).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await addMaterial({
      name: form.name,
      sku: form.sku || null,
      category: form.category,
      unit: form.unit || "ud",
      stock_qty: Number(form.stock_qty) || 0,
      min_stock: Number(form.min_stock) || 0,
      unit_cost: Number(form.unit_cost) || 0,
      supplier: form.supplier || null,
      notes: form.notes || null,
      active: true,
    });
    setForm(emptyForm);
    setShowForm(false);
    setSaving(false);
  };

  const adjustStock = async (id: string, current: number, delta: number) => {
    const next = Math.max(0, current + delta);
    await updateMaterial(id, { stock_qty: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventario</h1>
          <p className="text-muted-foreground">
            Materiales y consumibles del laboratorio
            {lowStockCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                {lowStockCount} con stock bajo
              </span>
            )}
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4" />
          Nuevo material
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alta de material</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label>Nombre *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>SKU</Label>
                <Input
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Categoría</Label>
                <Select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as MaterialCategory })
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {MATERIAL_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Unidad</Label>
                <Input
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  placeholder="ud, g, ml, kg…"
                />
              </div>
              <div className="space-y-2">
                <Label>Stock actual</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.stock_qty}
                  onChange={(e) => setForm({ ...form, stock_qty: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Stock mínimo</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.min_stock}
                  onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Coste unitario (€)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.unit_cost}
                  onChange={(e) => setForm({ ...form, unit_cost: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Proveedor</Label>
                <Input
                  value={form.supplier}
                  onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                />
              </div>
              <div className="flex items-end gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Guardando…" : "Guardar"}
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
            placeholder="Buscar material…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-48"
        >
          <option value="all">Todas las categorías</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {MATERIAL_CATEGORY_LABELS[c]}
            </option>
          ))}
        </Select>
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {loading ? (
            <p className="p-6 text-muted-foreground">Cargando…</p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-muted-foreground">No hay materiales</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Material</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Categoría</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Mínimo</th>
                  <th className="px-4 py-3 font-medium">Coste</th>
                  <th className="px-4 py-3 font-medium">Proveedor</th>
                  <th className="px-4 py-3 font-medium">Ajustar</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const low = m.stock_qty <= m.min_stock;
                  return (
                    <tr key={m.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">
                        <div className="flex items-center gap-2">
                          {m.name}
                          {low && <Badge variant="warning">Bajo</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{m.sku ?? "—"}</td>
                      <td className="px-4 py-3">
                        {MATERIAL_CATEGORY_LABELS[m.category]}
                      </td>
                      <td className={`px-4 py-3 font-semibold ${low ? "text-amber-700" : ""}`}>
                        {m.stock_qty} {m.unit}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {m.min_stock} {m.unit}
                      </td>
                      <td className="px-4 py-3">{formatCurrency(m.unit_cost)}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {m.supplier ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => adjustStock(m.id, m.stock_qty, -1)}
                          >
                            −
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 w-8 p-0"
                            onClick={() => adjustStock(m.id, m.stock_qty, 1)}
                          >
                            +
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
