import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, type UserRole } from "@/types";
import { formatDate } from "@/lib/utils";
import { Shield, User } from "lucide-react";

const ROLE_COLORS: Record<UserRole, "default" | "secondary" | "success" | "warning"> = {
  admin: "default",
  recepcion: "secondary",
  tecnico: "success",
  facturacion: "warning",
};

export function UsersPage() {
  const { users, loading } = useData();
  const { isDemo } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Usuarios y roles</h1>
        <p className="text-muted-foreground">
          Personal del laboratorio y permisos de acceso
        </p>
      </div>

      {isDemo && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4 text-sm text-amber-900">
            En modo demo se muestran usuarios de ejemplo. Con Supabase, los usuarios se
            crean al registrarse (tabla <code className="rounded bg-amber-100 px-1">profiles</code>
            ) y el rol se asigna en el alta o por un administrador.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => {
          const count = users.filter((u) => u.role === role).length;
          return (
            <Card key={role}>
              <CardContent className="flex items-center gap-3 p-5">
                <div className="rounded-lg bg-primary/10 p-2 text-primary">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{count}</p>
                  <p className="text-sm text-muted-foreground">{ROLE_LABELS[role]}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Equipo</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {loading ? (
            <p className="p-6 text-muted-foreground">Cargando…</p>
          ) : users.length === 0 ? (
            <p className="p-6 text-muted-foreground">No hay usuarios</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Usuario</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Rol</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Alta</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {u.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={u.full_name}
                            className="h-8 w-8 rounded-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <User className="h-4 w-4" />
                          </div>
                        )}
                        <span className="font-medium">{u.full_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant={ROLE_COLORS[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.active ? "success" : "secondary"}>
                        {u.active ? "Activo" : "Inactivo"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(u.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Permisos por rol</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-3 font-medium">Módulo</th>
                  <th className="pb-3 font-medium">Admin</th>
                  <th className="pb-3 font-medium">Recepción</th>
                  <th className="pb-3 font-medium">Técnico</th>
                  <th className="pb-3 font-medium">Facturación</th>
                </tr>
              </thead>
              <tbody className="text-center">
                {[
                  ["Dashboard", "✓", "✓", "✓", "✓"],
                  ["Órdenes", "✓", "✓", "✓", "Ver"],
                  ["Clientes", "✓", "✓", "Ver", "✓"],
                  ["Inventario", "✓", "Ver", "✓", "—"],
                  ["Facturación", "✓", "—", "—", "✓"],
                  ["Reportes", "✓", "Ver", "Ver", "✓"],
                  ["Usuarios", "✓", "—", "—", "—"],
                ].map(([mod, ...perms]) => (
                  <tr key={mod as string} className="border-b last:border-0">
                    <td className="py-2.5 text-left font-medium">{mod}</td>
                    {perms.map((p, i) => (
                      <td key={i} className="py-2.5 text-muted-foreground">
                        {p}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Las políticas RLS en Supabase permiten acceso al personal autenticado. Puedes
            restringir por rol en <code className="rounded bg-muted px-1">supabase/schema.sql</code>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
