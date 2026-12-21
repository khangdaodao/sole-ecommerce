import { CATALOG_PRODUCTS } from '../data/catalog.ts';
import type {
  AdminCustomer,
  AdminMessage,
  AdminNewsletterSubscriber,
  AdminStats,
  OrderRecord,
  OrderStage,
  PaymentStatus,
  Product,
  SavedAddress,
  UserProfile,
} from '../types/store.ts';

export interface ProductQueryParams {
  category?: string;
  gender?: string;
  size?: string;
  color?: string;
  line?: string;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sort?: string;
  page?: number;
  limit?: number;
  tag?: string;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuthSessionPayload {
  token: string;
  refreshToken?: string;
  user: UserProfile;
  wishlistIds: string[];
}

export interface RegisterResponse {
  token?: string;
  refreshToken?: string;
  user?: UserProfile;
  wishlistIds?: string[];
  requiresEmailConfirmation?: boolean;
  message?: string;
}

const SESSION_KEY = 'sole_auth_session_v2';

export function getStoredSession(): { token: string; refreshToken?: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string; refreshToken?: string };
    return parsed.token ? { token: parsed.token, refreshToken: parsed.refreshToken } : null;
  } catch {
    return null;
  }
}

export function getStoredToken(): string | null {
  return getStoredSession()?.token ?? null;
}

export function setStoredSession(token: string, refreshToken?: string): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token, refreshToken }));
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...init,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((data as { error?: string }).error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

function filterProductsLocally(params: ProductQueryParams): ProductListResponse {
  let list = [...CATALOG_PRODUCTS];
  if (params.tag === 'new-arrivals') list = list.filter((p) => p.newArrival);
  if (params.tag === 'best-sellers') list = list.filter((p) => p.bestSeller);
  if (params.tag === 'featured') list = list.filter((p) => p.featured);
  if (params.category && params.category !== 'All') {
    const cats = params.category.split(',').map((s) => s.trim().toLowerCase());
    list = list.filter((p) => cats.includes(p.category.toLowerCase()));
  }
  if (params.gender && params.gender !== 'All') {
    const g = params.gender.toLowerCase();
    list = list.filter((p) => p.gender.toLowerCase() === g || p.gender === 'Unisex');
  }
  if (params.line && params.line !== 'All') {
    const l = params.line.toLowerCase();
    list = list.filter((p) => p.collectionLine.toLowerCase() === l);
  }
  if (params.inStock) list = list.filter((p) => p.inStock);
  if (params.size) list = list.filter((p) => p.colorways.some((c) => (c.sizeStock[params.size!] ?? 0) > 0));
  if (params.color) {
    const cName = params.color.toLowerCase();
    list = list.filter((p) => p.colorways.some((c) => c.name.toLowerCase().includes(cName)));
  }
  if (params.minPrice !== undefined) list = list.filter((p) => p.price >= params.minPrice!);
  if (params.maxPrice !== undefined) list = list.filter((p) => p.price <= params.maxPrice!);
  if (params.q?.trim()) {
    const q = params.q.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.collectionLine.toLowerCase().includes(q)
    );
  }
  const page = params.page ?? 1;
  const limit = params.limit ?? 12;
  const start = (page - 1) * limit;
  return {
    items: list.slice(start, start + limit),
    total: list.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(totalLength(list) / limit)),
  };
}

function totalLength(arr: unknown[]): number {
  return arr.length;
}

export const api = {
  async listProducts(params: ProductQueryParams = {}): Promise<ProductListResponse> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== false) qs.set(k, String(v));
    });
    try {
      return await requestJson<ProductListResponse>(`/api/products?${qs.toString()}`);
    } catch {
      return filterProductsLocally(params);
    }
  },

  async getProduct(slug: string): Promise<{ product: Product; related: Product[] }> {
    try {
      return await requestJson<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) throw err;
      const product = CATALOG_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
      if (!product) throw new Error('Product not found');
      return {
        product,
        related: CATALOG_PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4),
      };
    }
  },

  async createOrder(payload: unknown): Promise<{ order: OrderRecord }> {
    return requestJson<{ order: OrderRecord }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getOrders(): Promise<{ orders: OrderRecord[] }> {
    return requestJson<{ orders: OrderRecord[] }>('/api/orders');
  },

  async trackOrder(orderNumber: string): Promise<{ order: OrderRecord }> {
    const clean = orderNumber.replace(/^#/, '').trim();
    return requestJson<{ order: OrderRecord }>(`/api/orders/${encodeURIComponent(clean)}`);
  },

  async login(email: string, password: string): Promise<AuthSessionPayload> {
    return requestJson<AuthSessionPayload>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async register(fullName: string, email: string, password: string): Promise<RegisterResponse> {
    return requestJson<RegisterResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
  },

  async refreshSession(refreshToken: string): Promise<AuthSessionPayload> {
    return requestJson<AuthSessionPayload>('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return requestJson<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async changePassword(newPassword: string): Promise<{ message: string }> {
    return requestJson<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  },

  async getProfile(): Promise<{ profile: UserProfile; wishlistIds: string[] }> {
    return requestJson<{ profile: UserProfile; wishlistIds: string[] }>('/api/account/profile');
  },

  async updateProfile(fullName: string, phone: string): Promise<{ profile: UserProfile; wishlistIds: string[] }> {
    return requestJson<{ profile: UserProfile; wishlistIds: string[] }>('/api/account/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName, phone }),
    });
  },

  async addAddress(payload: {
    label: string;
    recipientName: string;
    phone: string;
    province: string;
    district: string;
    ward: string;
    streetAddress: string;
  }): Promise<{ addresses: SavedAddress[] }> {
    return requestJson<{ addresses: SavedAddress[] }>('/api/account/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteAddress(id: string): Promise<{ addresses: SavedAddress[] }> {
    return requestJson<{ addresses: SavedAddress[] }>(`/api/account/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async toggleWishlist(productId: string): Promise<{ added: boolean; wishlistIds: string[] }> {
    return requestJson<{ added: boolean; wishlistIds: string[] }>('/api/account/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
  },

  async subscribeNewsletter(email: string): Promise<{ message: string }> {
    return requestJson<{ message: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async submitContact(payload: { name: string; email: string; topic: string; message: string }): Promise<{ message: string }> {
    return requestJson<{ message: string }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  admin: {
    async getStats(): Promise<AdminStats> {
      return requestJson<AdminStats>('/api/admin/stats');
    },
    async listProducts(): Promise<{ products: Product[] }> {
      return requestJson<{ products: Product[] }>('/api/admin/products');
    },
    async createProduct(payload: Partial<Product>): Promise<{ product: Product }> {
      return requestJson<{ product: Product }>('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    async updateProduct(id: string, payload: Partial<Product>): Promise<{ product: Product }> {
      return requestJson<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    async deleteProduct(id: string): Promise<{ deleted: boolean; id: string }> {
      return requestJson<{ deleted: boolean; id: string }>(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    },
    async listOrders(params?: { status?: string; q?: string }): Promise<{ orders: OrderRecord[] }> {
      const qs = new URLSearchParams();
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      if (params?.q?.trim()) qs.set('q', params.q.trim());
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return requestJson<{ orders: OrderRecord[] }>(`/api/admin/orders${suffix}`);
    },
    async updateOrderStatus(
      id: string,
      payload: { status: OrderStage; paymentStatus?: PaymentStatus; note?: string }
    ): Promise<{ order: OrderRecord }> {
      return requestJson<{ order: OrderRecord }>(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    async listCustomers(): Promise<{ customers: AdminCustomer[] }> {
      return requestJson<{ customers: AdminCustomer[] }>('/api/admin/customers');
    },
    async listMessages(): Promise<{ messages: AdminMessage[]; subscribers: AdminNewsletterSubscriber[] }> {
      return requestJson<{ messages: AdminMessage[]; subscribers: AdminNewsletterSubscriber[] }>('/api/admin/messages');
    },
  },
};
