import API from "../api";

export type CustomerRecord = {
  id?: string | number;
  name: string;
  phone?: string;
  purchase_date?: string;
  products?: any;
};

export type ProductRecord = {
  id?: string | number;
  name: string;
  quantity: number;
  cost_price?: number;
  unit_price: number;
  category?: string;
  unit_of_measurement?: string;
  variants?: Array<{
    id?: string | number;
    unit_label: string;
    cost_price?: number;
    unit_price: number;
    quantity?: number;
    is_default?: boolean;
    hidden?: boolean;
  }>;
};

export type DamagedRecord = {
  id?: string | number;
  product_name: string;
  quantity: string | number;
  reason?: string;
  action_taken?: string;
  date?: string;
  logged_at?: string;
  created_at?: string;
  unit_of_measurement?: string;
};

export type DashboardRaw = {
  customers: CustomerRecord[];
  products: ProductRecord[];
  damaged: DamagedRecord[];
};

const DASHBOARD_TIMEOUT = 30000;

const safeNumber = (value: any): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const normalizeCustomers = (customers: any[]): CustomerRecord[] => {
  return (customers || []).map((c) => ({
    id: c.id,
    name: c.name || "",
    phone: c.phone,
    purchase_date: c.purchase_date,
    // parse products once here; if already array, pass through
    products: typeof c.products === "string" ? (() => {
      try {
        return JSON.parse(c.products);
      } catch (err) {
        console.warn("Failed to parse customer products", err);
        return [];
      }
    })() : c.products || [],
  }));
};

const normalizeProducts = (products: any[]): ProductRecord[] => {
  return (products || []).map((p) => ({
    id: p.id,
    name: p.name || "",
    quantity: safeNumber(p.quantity),
    cost_price: safeNumber(p.cost_price),
    unit_price: safeNumber(p.unit_price),
    category: p.category,
    unit_of_measurement: p.unit_of_measurement,
    variants: Array.isArray(p.variants)
      ? p.variants.map((v: any) => ({
          id: v.id,
          unit_label: v.unit_label || v.unit || "",
          cost_price: safeNumber(v.cost_price),
          unit_price: safeNumber(v.unit_price),
          quantity: safeNumber(v.quantity),
          is_default: Boolean(v.is_default),
          hidden: Boolean(v.hidden),
        }))
      : [],
  }));
};

const normalizeDamaged = (damaged: any[]): DamagedRecord[] => {
  return (damaged || []).map((d) => ({
    id: d.id,
    product_name: d.product_name || d.product || "",
    quantity: d.quantity || d.qty || 0,
    reason: d.reason,
    action_taken: d.action_taken,
    date: d.date || d.created_at,
    logged_at: (d as any).logged_at,
    created_at: d.created_at,
    unit_of_measurement: d.unit_of_measurement,
  }));
};

export const dashboardService = {
  async fetchAll(): Promise<DashboardRaw> {
    const [customersRes, productsRes, damagedRes] = await Promise.all([
      API.get("/customers", { timeout: DASHBOARD_TIMEOUT }),
      API.get("/products", { timeout: DASHBOARD_TIMEOUT }),
      API.get("/damaged-products", { timeout: DASHBOARD_TIMEOUT }),
    ]);

    return {
      customers: normalizeCustomers(customersRes.data || []),
      products: normalizeProducts(productsRes.data || []),
      damaged: normalizeDamaged(damagedRes.data || []),
    };
  },
};

export default dashboardService;
