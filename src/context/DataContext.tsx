import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Client, Invoice, Material, Profile, WorkOrder, OrderStatus } from "@/types";
import {
  DEMO_CLIENTS,
  DEMO_INVOICES,
  DEMO_MATERIALS,
  DEMO_ORDERS,
  DEMO_USERS,
} from "@/lib/demo-data";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

interface DataContextValue {
  clients: Client[];
  orders: WorkOrder[];
  materials: Material[];
  invoices: Invoice[];
  users: Profile[];
  loading: boolean;
  refresh: () => Promise<void>;
  addClient: (client: Omit<Client, "id" | "created_at">) => Promise<void>;
  updateClient: (id: string, patch: Partial<Client>) => Promise<void>;
  addOrder: (
    order: Omit<WorkOrder, "id" | "created_at" | "updated_at" | "order_number">
  ) => Promise<void>;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<void>;
  updateOrder: (id: string, patch: Partial<WorkOrder>) => Promise<void>;
  addMaterial: (material: Omit<Material, "id" | "created_at">) => Promise<void>;
  updateMaterial: (id: string, patch: Partial<Material>) => Promise<void>;
  addInvoice: (
    invoice: Omit<Invoice, "id" | "created_at" | "invoice_number">
  ) => Promise<void>;
  updateInvoice: (id: string, patch: Partial<Invoice>) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function nextOrderNumber(orders: WorkOrder[]) {
  const year = new Date().getFullYear();
  const seq = orders.length + 1;
  return `OT-${year}-${String(seq).padStart(3, "0")}`;
}

function nextInvoiceNumber(invoices: Invoice[]) {
  const year = new Date().getFullYear();
  const seq = invoices.length + 1;
  return `FAC-${year}-${String(seq).padStart(3, "0")}`;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, isDemo } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDemo = useCallback(() => {
    setClients(DEMO_CLIENTS);
    setOrders(DEMO_ORDERS);
    setMaterials(DEMO_MATERIALS);
    setInvoices(DEMO_INVOICES);
    setUsers(DEMO_USERS);
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    if (isDemo || !isSupabaseConfigured || !supabase || !user) {
      loadDemo();
      return;
    }

    setLoading(true);
    const [c, o, m, i, u] = await Promise.all([
      supabase.from("clients").select("*").order("name"),
      supabase.from("work_orders").select("*, client:clients(*)").order("created_at", { ascending: false }),
      supabase.from("materials").select("*").order("name"),
      supabase.from("invoices").select("*, client:clients(*)").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("full_name"),
    ]);

    setClients((c.data as Client[]) ?? []);
    setOrders((o.data as WorkOrder[]) ?? []);
    setMaterials((m.data as Material[]) ?? []);
    setInvoices((i.data as Invoice[]) ?? []);
    setUsers((u.data as Profile[]) ?? []);
    setLoading(false);
  }, [isDemo, user, loadDemo]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    void refresh();
  }, [user, refresh]);

  const addClient = useCallback(
    async (client: Omit<Client, "id" | "created_at">) => {
      if (isDemo || !supabase) {
        setClients((prev) => [
          {
            ...client,
            id: crypto.randomUUID(),
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        return;
      }
      await supabase.from("clients").insert(client);
      await refresh();
    },
    [isDemo, refresh]
  );

  const updateClient = useCallback(
    async (id: string, patch: Partial<Client>) => {
      if (isDemo || !supabase) {
        setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
        return;
      }
      await supabase.from("clients").update(patch).eq("id", id);
      await refresh();
    },
    [isDemo, refresh]
  );

  const addOrder = useCallback(
    async (order: Omit<WorkOrder, "id" | "created_at" | "updated_at" | "order_number">) => {
      if (isDemo || !supabase) {
        const now = new Date().toISOString();
        setOrders((prev) => [
          {
            ...order,
            id: crypto.randomUUID(),
            order_number: nextOrderNumber(prev),
            created_at: now,
            updated_at: now,
          },
          ...prev,
        ]);
        return;
      }
      const order_number = nextOrderNumber(orders);
      await supabase.from("work_orders").insert({ ...order, order_number });
      await refresh();
    },
    [isDemo, orders, refresh]
  );

  const updateOrderStatus = useCallback(
    async (id: string, status: OrderStatus) => {
      const delivered_at = status === "entregada" ? new Date().toISOString() : undefined;
      if (isDemo || !supabase) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status,
                  delivered_at: delivered_at ?? o.delivered_at,
                  updated_at: new Date().toISOString(),
                }
              : o
          )
        );
        return;
      }
      await supabase
        .from("work_orders")
        .update({ status, ...(delivered_at ? { delivered_at } : {}) })
        .eq("id", id);
      await refresh();
    },
    [isDemo, refresh]
  );

  const updateOrder = useCallback(
    async (id: string, patch: Partial<WorkOrder>) => {
      if (isDemo || !supabase) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === id ? { ...o, ...patch, updated_at: new Date().toISOString() } : o
          )
        );
        return;
      }
      await supabase.from("work_orders").update(patch).eq("id", id);
      await refresh();
    },
    [isDemo, refresh]
  );

  const addMaterial = useCallback(
    async (material: Omit<Material, "id" | "created_at">) => {
      if (isDemo || !supabase) {
        setMaterials((prev) => [
          { ...material, id: crypto.randomUUID(), created_at: new Date().toISOString() },
          ...prev,
        ]);
        return;
      }
      await supabase.from("materials").insert(material);
      await refresh();
    },
    [isDemo, refresh]
  );

  const updateMaterial = useCallback(
    async (id: string, patch: Partial<Material>) => {
      if (isDemo || !supabase) {
        setMaterials((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
        return;
      }
      await supabase.from("materials").update(patch).eq("id", id);
      await refresh();
    },
    [isDemo, refresh]
  );

  const addInvoice = useCallback(
    async (invoice: Omit<Invoice, "id" | "created_at" | "invoice_number">) => {
      if (isDemo || !supabase) {
        setInvoices((prev) => [
          {
            ...invoice,
            id: crypto.randomUUID(),
            invoice_number: nextInvoiceNumber(prev),
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        return;
      }
      const invoice_number = nextInvoiceNumber(invoices);
      await supabase.from("invoices").insert({ ...invoice, invoice_number });
      await refresh();
    },
    [isDemo, invoices, refresh]
  );

  const updateInvoice = useCallback(
    async (id: string, patch: Partial<Invoice>) => {
      if (isDemo || !supabase) {
        setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
        return;
      }
      await supabase.from("invoices").update(patch).eq("id", id);
      await refresh();
    },
    [isDemo, refresh]
  );

  const value = useMemo(
    () => ({
      clients,
      orders,
      materials,
      invoices,
      users,
      loading,
      refresh,
      addClient,
      updateClient,
      addOrder,
      updateOrderStatus,
      updateOrder,
      addMaterial,
      updateMaterial,
      addInvoice,
      updateInvoice,
    }),
    [
      clients,
      orders,
      materials,
      invoices,
      users,
      loading,
      refresh,
      addClient,
      updateClient,
      addOrder,
      updateOrderStatus,
      updateOrder,
      addMaterial,
      updateMaterial,
      addInvoice,
      updateInvoice,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData debe usarse dentro de DataProvider");
  return ctx;
}
