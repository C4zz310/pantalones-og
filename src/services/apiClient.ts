import type { TrouserDesignState } from '../types/designer';

// Token stored strictly in JS memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;
const GUEST_CART_SESSION = `ps_sess_${Math.random().toString(36).slice(2, 12)}`;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-cart-session': GUEST_CART_SESSION,
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Error HTTP ${res.status}`);
  }
  return data as T;
}

export interface ApiUser {
  id: number;
  fullName: string;
  email: string;
  role: 'cliente' | 'administrador';
  phone?: string | null;
  city?: string | null;
  address?: string | null;
  createdAt?: string;
}

export interface ApiProduct {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  price_cop: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  pattern_id: number | null;
  cut_code: string | null;
  cut_name: string | null;
  material_id: number | null;
  material_code: string | null;
  material_name: string | null;
  image_url: string;
  available_sizes: string[];
  stock: number;
  is_available: boolean;
  is_featured: boolean;
}

export interface ApiCart {
  cartId: number;
  items: Array<{
    id: number;
    item_type: 'product' | 'custom_design';
    product_id: number | null;
    design_id: number | null;
    size_code: string;
    quantity: number;
    unit_price_cop: number;
    product_name?: string;
    product_image?: string;
    design_name?: string;
    snapshot: Record<string, unknown>;
  }>;
  subtotalCop: number;
  shippingCop: number;
  totalCop: number;
}

export const apiClient = {
  // Auth
  register: (body: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
    address?: string;
  }) => request<{ token: string; user: ApiUser }>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: ApiUser }>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  adminBootstrapStatus: () =>
    request<{ hasAdmin: boolean; requiresSetupCode: boolean }>('/api/auth/admin-bootstrap/status'),

  bootstrapAdmin: (body: { fullName: string; email: string; password: string; setupCode?: string }) =>
    request<{ token: string; user: ApiUser }>('/api/auth/admin-bootstrap', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  forgotPassword: (email: string) =>
    request<{ message: string; resetTokenPreview?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (body: { token: string; newPassword: string }) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  me: () => request<{ user: ApiUser }>('/api/auth/me'),

  // User
  updateProfile: (body: { fullName: string; phone?: string; city?: string; address?: string }) =>
    request<{ profile: ApiUser }>('/api/users/profile', { method: 'PUT', body: JSON.stringify(body) }),

  getMyDesigns: () => request<{ designs: Array<Record<string, unknown>> }>('/api/users/designs'),
  getMyOrders: () => request<{ orders: Array<Record<string, unknown>> }>('/api/users/orders'),

  // Catalog
  listProducts: (params?: { category?: string; cut?: string; material?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.cut) qs.set('cut', params.cut);
    if (params?.material) qs.set('material', params.material);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ products: ApiProduct[] }>(`/api/products${suffix}`);
  },

  getProduct: (id: number) => request<{ product: ApiProduct }>(`/api/products/${id}`),

  getMetadata: () =>
    request<{
      categories: Array<{ id: number; slug: string; name: string; description: string }>;
      materials: Array<{
        id: number;
        code: string;
        name: string;
        weight_gsm: number;
        price_modifier_cop: number;
        texture_intensity: string;
        is_active: boolean;
      }>;
      patterns: Array<{ id: number; cut_code: string; name: string; base_price_cop: number }>;
      sizeCharts: Array<{
        size_code: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
        size_name: string;
        body_waist_cm: string;
        body_hip_cm: string;
        body_inseam_cm: string;
        body_outseam_cm: string;
        base_front_rise_cm: string;
        base_back_rise_cm: string;
        base_thigh_cm: string;
        base_knee_cm: string;
        base_hem_cm: string;
        base_waist_height_cm: string;
        base_knee_position_cm: string;
        base_hip_height_cm: string;
      }>;
    }>('/api/products/metadata'),

  // Designs
  saveDesign: (design: TrouserDesignState) => {
    const payload = {
      name: design.name,
      cutCode: design.cutCode,
      sizeCode: design.sizeCode,
      isCustomMeasurements: design.isCustomMeasurements,
      materialCode: design.fabric.materialCode,
      colorHex: design.fabric.colorHex,
      threadColor: design.fabric.threadColor,
      stitchColor: design.fabric.stitchColor,
      fabricSettings: design.fabric,
      constructionDetails: design.construction,
      editorMeta: { version: 1 },
      estimatedPriceCop: design.estimatedPriceCop,
      isPublic: false,
      measurements: design.measurements,
      elements: design.elements,
    };
    if (design.id) {
      return request<{ design: Record<string, unknown> }>(`/api/designs/${design.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    return request<{ design: Record<string, unknown> }>('/api/designs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteDesign: (id: number) => request<{ deleted: boolean }>(`/api/designs/${id}`, { method: 'DELETE' }),

  // Cart & Orders
  getCart: () => request<ApiCart>('/api/orders/cart'),

  addToCart: (body: {
    itemType: 'product' | 'custom_design';
    productId?: number;
    designId?: number;
    sizeCode: string;
    quantity: number;
    customSnapshot?: Record<string, unknown>;
    unitPriceCop?: number;
  }) => request<ApiCart>('/api/orders/cart/items', { method: 'POST', body: JSON.stringify(body) }),

  updateCartQuantity: (itemId: number, quantity: number) =>
    request<ApiCart>(`/api/orders/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (itemId: number) =>
    request<ApiCart>(`/api/orders/cart/items/${itemId}`, { method: 'DELETE' }),

  createOrder: (body: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingCity: string;
    shippingAddress: string;
    notes?: string;
  }) => request<{ order: Record<string, unknown> }>('/api/orders', { method: 'POST', body: JSON.stringify(body) }),

  // Admin
  adminSummary: () =>
    request<{
      summary: {
        totalOrders: number;
        totalUsers: number;
        availableProducts: number;
        customDesigns: number;
        totalSalesCop: number;
      };
    }>('/api/admin/summary'),
  adminProducts: () => request<{ products: ApiProduct[] }>('/api/admin/products'),
  adminCreateProduct: (body: Record<string, unknown>) =>
    request<{ product: ApiProduct }>('/api/admin/products', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateProduct: (id: number, body: Record<string, unknown>) =>
    request<{ product: ApiProduct }>(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteProduct: (id: number) =>
    request<{ deleted: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  adminCreateCategory: (body: { slug: string; name: string; description?: string }) =>
    request('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateSizeChart: (sizeCode: string, body: Record<string, number>) =>
    request(`/api/admin/size-charts/${sizeCode}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminUpdateMaterial: (id: number, body: Record<string, unknown>) =>
    request(`/api/admin/materials/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminOrders: () => request<{ orders: Array<Record<string, unknown>> }>('/api/admin/orders'),
  adminUpdateOrderStatus: (id: number, status: string, note?: string) =>
    request(`/api/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }),
  adminUsers: () => request<{ users: Array<Record<string, unknown>> }>('/api/admin/users'),
  adminDesigns: () => request<{ designs: Array<Record<string, unknown>> }>('/api/admin/designs'),
};
