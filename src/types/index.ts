export type UserRole = "admin" | "recepcion" | "tecnico" | "facturacion";

export type OrderStatus =
  | "recibida"
  | "en_diseno"
  | "en_proceso"
  | "control_calidad"
  | "lista"
  | "entregada"
  | "cancelada";

export type WorkType =
  | "corona"
  | "puente"
  | "protesis"
  | "carilla"
  | "implante"
  | "ortodoncia"
  | "ferula"
  | "otro";

export type InvoiceStatus = "borrador" | "emitida" | "pagada" | "vencida" | "anulada";

export type MaterialCategory =
  | "zirconio"
  | "metal"
  | "ceramica"
  | "resina"
  | "impresion_3d"
  | "consumible"
  | "otro";

/** Proveedores OAuth soportados por Supabase Auth */
export type OAuthProvider = "google" | "azure" | "github" | "apple";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  active: boolean;
  created_at: string;
}

export interface Client {
  id: string;
  name: string;
  clinic_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  tax_id: string | null;
  notes: string | null;
  active: boolean;
  created_at: string;
}

export interface WorkOrder {
  id: string;
  order_number: string;
  client_id: string;
  patient_name: string;
  work_type: WorkType;
  description: string | null;
  tooth_numbers: string | null;
  material: string | null;
  color_shade: string | null;
  status: OrderStatus;
  priority: "normal" | "urgente";
  received_at: string;
  due_date: string | null;
  delivered_at: string | null;
  price: number;
  assigned_to: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
  technician?: Profile;
}

export interface Material {
  id: string;
  name: string;
  sku: string | null;
  category: MaterialCategory;
  unit: string;
  stock_qty: number;
  min_stock: number;
  unit_cost: number;
  supplier: string | null;
  notes: string | null;
  active: boolean;
  created_at: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  client_id: string;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string | null;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  notes: string | null;
  paid_at: string | null;
  created_at: string;
  client?: Client;
  items?: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  work_order_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface OrderStatusHistory {
  id: string;
  work_order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  changed_by: string | null;
  notes: string | null;
  created_at: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  recepcion: "Recepción",
  tecnico: "Técnico",
  facturacion: "Facturación",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  recibida: "Recibida",
  en_diseno: "En diseño",
  en_proceso: "En proceso",
  control_calidad: "Control calidad",
  lista: "Lista",
  entregada: "Entregada",
  cancelada: "Cancelada",
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  recibida: "bg-slate-100 text-slate-700",
  en_diseno: "bg-violet-100 text-violet-700",
  en_proceso: "bg-blue-100 text-blue-700",
  control_calidad: "bg-amber-100 text-amber-700",
  lista: "bg-emerald-100 text-emerald-700",
  entregada: "bg-teal-100 text-teal-700",
  cancelada: "bg-red-100 text-red-700",
};

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  corona: "Corona",
  puente: "Puente",
  protesis: "Prótesis",
  carilla: "Carilla",
  implante: "Implante",
  ortodoncia: "Ortodoncia",
  ferula: "Férula",
  otro: "Otro",
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  borrador: "Borrador",
  emitida: "Emitida",
  pagada: "Pagada",
  vencida: "Vencida",
  anulada: "Anulada",
};

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  zirconio: "Zirconio",
  metal: "Metal",
  ceramica: "Cerámica",
  resina: "Resina",
  impresion_3d: "Impresión 3D",
  consumible: "Consumible",
  otro: "Otro",
};

export const OAUTH_PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: "Google",
  azure: "Microsoft",
  github: "GitHub",
  apple: "Apple",
};
