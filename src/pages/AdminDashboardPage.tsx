import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Box,
  Inbox,
  Mail,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { US_SIZES } from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';
import { api } from '../lib/api.ts';
import type {
  AdminCustomer,
  AdminMessage,
  AdminNewsletterSubscriber,
  AdminStats,
  OrderRecord,
  OrderStage,
  PaymentStatus,
  Product,
  ProductColorway,
  SneakerCategory,
  SneakerGender,
  SoleCollectionLine,
} from '../types/store.ts';
import { Badge } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

type AdminTab = 'overview' | 'products' | 'orders' | 'customers' | 'inbox';

const CATEGORIES: SneakerCategory[] = ['Running', 'Lifestyle', 'Casual', 'Trail'];
const GENDERS: SneakerGender[] = ['Unisex', 'Men', 'Women'];
const COLLECTION_LINES: SoleCollectionLine[] = ['SOLE Run', 'SOLE Studio', 'SOLE Heritage', 'SOLE Trail'];
const ORDER_STAGES: OrderStage[] = ['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'authorized_demo', 'awaiting_transfer', 'paid'];

function buildDefaultStock(qty = 5): Record<string, number> {
  const map: Record<string, number> = {};
  for (const s of US_SIZES) map[s] = qty;
  return map;
}

function totalStockOfProduct(product: Product): number {
  return product.colorways.reduce(
    (sum, c) => sum + Object.values(c.sizeStock).reduce((s, q) => s + (Number(q) || 0), 0),
    0
  );
}

function statusTone(status: OrderStage): 'neutral' | 'accent' | 'success' | 'warning' | 'error' | 'dark' {
  if (status === 'delivered') return 'success';
  if (status === 'cancelled') return 'error';
  if (status === 'shipped') return 'dark';
  if (status === 'processing') return 'warning';
  return 'accent';
}

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface ProductDraft {
  id?: string;
  name: string;
  slug: string;
  category: SneakerCategory;
  gender: SneakerGender;
  collectionLine: SoleCollectionLine;
  price: string;
  badge: string;
  featured: boolean;
  newArrival: boolean;
  bestSeller: boolean;
  description: string;
  detailsText: string;
  colorways: ProductColorway[];
}

function emptyDraft(): ProductDraft {
  return {
    name: '',
    slug: '',
    category: 'Running',
    gender: 'Unisex',
    collectionLine: 'SOLE Run',
    price: '185',
    badge: 'NEW',
    featured: false,
    newArrival: true,
    bestSeller: false,
    description: 'Minimalist architectural sneaker crafted for balanced everyday cushioning and durability.',
    detailsText: 'Recycled technical knit upper\nBio-based EVA midsole cushioning',
    colorways: [
      {
        name: 'Sage Olive',
        hex: '#66745B',
        images: ['/images/studio-stride-olive.jpg'],
        sizeStock: buildDefaultStock(5),
      },
    ],
  };
}

function draftFromProduct(p: Product): ProductDraft {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category: p.category,
    gender: p.gender,
    collectionLine: p.collectionLine,
    price: String(p.price),
    badge: p.badge ?? '',
    featured: Boolean(p.featured),
    newArrival: Boolean(p.newArrival),
    bestSeller: Boolean(p.bestSeller),
    description: p.description,
    detailsText: p.details.join('\n'),
    colorways: structuredClone(p.colorways),
  };
}

export function AdminDashboardPage() {
  const { user, authLoading, pushToast } = useStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [subscribers, setSubscribers] = useState<AdminNewsletterSubscriber[]>([]);

  // Filters
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [nextOrderStatus, setNextOrderStatus] = useState<OrderStage>('confirmed');
  const [nextPaymentStatus, setNextPaymentStatus] = useState<PaymentStatus>('pending');
  const [trackingNote, setTrackingNote] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  const isAdmin = user?.role === 'admin';

  const loadAll = useCallback(
    async (silent = false) => {
      if (!isAdmin) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [statsRes, productsRes, ordersRes, customersRes, messagesRes] = await Promise.all([
          api.admin.getStats(),
          api.admin.listProducts(),
          api.admin.listOrders(),
          api.admin.listCustomers(),
          api.admin.listMessages(),
        ]);
        setStats(statsRes);
        setProducts(productsRes.products);
        setOrders(ordersRes.orders);
        setCustomers(customersRes.customers);
        setMessages(messagesRes.messages);
        setSubscribers(messagesRes.subscribers);
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, pushToast]
  );

  useEffect(() => {
    if (isAdmin) {
      loadAll(false);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [isAdmin, authLoading, loadAll]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (productCategoryFilter !== 'All' && p.category !== productCategoryFilter) return false;
      if (productSearch.trim()) {
        const q = productSearch.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.collectionLine.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, productCategoryFilter, productSearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (orderSearch.trim()) {
        const q = orderSearch.trim().toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customer.fullName.toLowerCase().includes(q) ||
          o.customer.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const openCreateModal = () => {
    setDraft(emptyDraft());
    setActiveColorIdx(0);
    setProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setDraft(draftFromProduct(product));
    setActiveColorIdx(0);
    setProductModalOpen(true);
  };

  const updateActiveColorway = (patch: Partial<ProductColorway>) => {
    setDraft((prev) => ({
      ...prev,
      colorways: prev.colorways.map((c, idx) => (idx === activeColorIdx ? { ...c, ...patch } : c)),
    }));
  };

  const addColorway = () => {
    setDraft((prev) => {
      const next = [
        ...prev.colorways,
        {
          name: `Colorway ${prev.colorways.length + 1}`,
          hex: '#222222',
          images: ['/images/studio-tempo-obsidian.jpg'],
          sizeStock: buildDefaultStock(4),
        },
      ];
      setActiveColorIdx(next.length - 1);
      return { ...prev, colorways: next };
    });
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const price = Number(draft.price);
    if (!draft.name.trim() || Number.isNaN(price) || price <= 0) {
      pushToast('Please enter a valid product name and positive price.', 'error');
      return;
    }
    setSavingProduct(true);
    try {
      const payload = {
        name: draft.name.trim(),
        slug: draft.slug.trim() || undefined,
        category: draft.category,
        gender: draft.gender,
        collectionLine: draft.collectionLine,
        price,
        badge: draft.badge.trim() || undefined,
        featured: draft.featured,
        newArrival: draft.newArrival,
        bestSeller: draft.bestSeller,
        description: draft.description.trim(),
        details: draft.detailsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        colorways: draft.colorways.map((c) => ({
          ...c,
          images: c.images.map((im) => im.trim()).filter(Boolean),
        })),
      };

      if (draft.id) {
        await api.admin.updateProduct(draft.id, payload);
        pushToast(`Updated ${draft.name}.`, 'success');
      } else {
        await api.admin.createProduct(payload);
        pushToast(`Created ${draft.name}.`, 'success');
      }
      setProductModalOpen(false);
      await loadAll(true);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteTarget) return;
    setDeletingProduct(true);
    try {
      await api.admin.deleteProduct(deleteTarget.id);
      pushToast(`Deleted ${deleteTarget.name}.`, 'info');
      setDeleteTarget(null);
      await loadAll(true);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    } finally {
      setDeletingProduct(false);
    }
  };

  const openOrderModal = (order: OrderRecord) => {
    setSelectedOrder(order);
    setNextOrderStatus(order.status);
    setNextPaymentStatus(order.paymentStatus);
    setTrackingNote('');
  };

  const handleUpdateOrderStatus = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder?.id) return;
    setSavingOrder(true);
    try {
      const res = await api.admin.updateOrderStatus(selectedOrder.id, {
        status: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        note: trackingNote.trim() || undefined,
      });
      setSelectedOrder(res.order);
      pushToast(`Order #${res.order.orderNumber} updated to ${res.order.status}.`, 'success');
      await loadAll(true);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update order.', 'error');
    } finally {
      setSavingOrder(false);
    }
  };

  if (authLoading || (isAdmin && loading && !stats)) {
    return (
      <div className="mx-auto max-w-[1320px] px-5 py-12 md:px-10">
        <div className="h-10 w-72 rounded skeleton-shimmer" />
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-[8px] skeleton-shimmer" />
          ))}
        </div>
        <div className="mt-6 h-80 rounded-[8px] skeleton-shimmer" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-[540px] px-5 py-20 text-center">
        <SeoHead title="Admin Dashboard" />
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F3F0] text-[#191919]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="font-display text-[30px] font-semibold">Admin authentication required</h1>
        <p className="mt-2 text-[14px] text-[#858585]">
          Sign in with an administrator account to manage SOLE products, inventory, orders, and customers.
        </p>
        <Button className="mt-6" onClick={() => navigate('/auth')}>
          Sign In as Admin
        </Button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-[540px] px-5 py-20 text-center">
        <SeoHead title="Access Denied" />
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#F9ECEA] text-[#B84A39]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="font-display text-[30px] font-semibold">Administrator access only</h1>
        <p className="mt-2 text-[14px] text-[#858585]">
          Your account ({user.email}) has the <strong>customer</strong> role. Switch to an admin account to access this console.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" onClick={() => navigate('/account')}>
            Go to Account
          </Button>
          <Button onClick={() => navigate('/auth')}>Switch Account</Button>
        </div>
      </div>
    );
  }

  const maxDailyRevenue = Math.max(...(stats?.dailyRevenue.map((d) => d.revenue) ?? [1]), 1);
  const activeColorway = draft.colorways[activeColorIdx] ?? draft.colorways[0];

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-10 md:py-12">
      <SeoHead title="Admin Console" description="SOLE Studio Operations & Analytics Dashboard." />

      {/* Top Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#EAEAE7] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#66745B]">
            SOLE Operations · Live Supabase DB
          </p>
          <h1 className="mt-1 font-display text-[30px] font-semibold text-[#191919] md:text-[38px]">
            Admin Console
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => loadAll(true)} loading={refreshing}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" /> New Product
          </Button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ['overview', 'Overview', BarChart3],
            ['products', `Products (${products.length})`, Box],
            ['orders', `Orders (${orders.length})`, ShoppingBag],
            ['customers', `Customers (${customers.length})`, Users],
            ['inbox', `Inbox (${messages.length})`, Inbox],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-[4px] border px-4 py-2 text-[13px] font-medium transition-colors ${
              tab === key
                ? 'border-[#191919] bg-[#191919] text-white'
                : 'border-[#EAEAE7] bg-white text-[#191919] hover:border-[#191919]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && stats && (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#858585]">Total Revenue</p>
              <p className="mt-2 font-display text-[26px] font-semibold tabular-nums text-[#191919] md:text-[30px]">
                {formatMoney(stats.totalRevenue)}
              </p>
              <p className="mt-1 text-[12px] text-[#4A6B4E]">Excluding cancelled orders</p>
            </div>
            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#858585]">Total Orders</p>
              <p className="mt-2 font-display text-[26px] font-semibold tabular-nums text-[#191919] md:text-[30px]">
                {stats.totalOrders}
              </p>
              <p className="mt-1 text-[12px] text-[#858585]">Synced via PostgreSQL RPC</p>
            </div>
            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#858585]">Active Models</p>
              <p className="mt-2 font-display text-[26px] font-semibold tabular-nums text-[#191919] md:text-[30px]">
                {stats.activeProducts}
              </p>
              <p className="mt-1 text-[12px] text-[#858585]">{stats.lowStockCount} low-stock size alerts</p>
            </div>
            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#858585]">Registered Users</p>
              <p className="mt-2 font-display text-[26px] font-semibold tabular-nums text-[#191919] md:text-[30px]">
                {stats.totalCustomers}
              </p>
              <p className="mt-1 text-[12px] text-[#858585]">Supabase Auth profiles</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Custom SVG Revenue Chart */}
            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 lg:col-span-8">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-[18px] font-medium text-[#191919]">7-Day Revenue</h2>
                  <p className="text-[12px] text-[#858585]">Daily gross revenue in USD</p>
                </div>
                <Badge tone="accent">Live</Badge>
              </div>
              <div className="h-[230px] w-full">
                <svg viewBox="0 0 640 210" className="h-full w-full" role="img" aria-label="7-day revenue bar chart">
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = 165 - t * 135;
                    return (
                      <g key={t}>
                        <line x1="48" x2="624" y1={y} y2={y} stroke="#EAEAE7" strokeDasharray="3 3" />
                        <text x="42" y={y + 4} textAnchor="end" fontSize="10" fill="#858585">
                          ${Math.round(maxDailyRevenue * t)}
                        </text>
                      </g>
                    );
                  })}
                  {stats.dailyRevenue.map((day, idx) => {
                    const barW = 48;
                    const gap = (576 - barW * stats.dailyRevenue.length) / Math.max(stats.dailyRevenue.length, 1);
                    const x = 58 + idx * (barW + gap);
                    const height = Math.max(day.revenue > 0 ? 6 : 2, (day.revenue / maxDailyRevenue) * 135);
                    const y = 165 - height;
                    return (
                      <g key={day.date}>
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={height}
                          rx="4"
                          fill={day.revenue > 0 ? '#66745B' : '#EAEAE7'}
                        />
                        {day.revenue > 0 && (
                          <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="10" fontWeight="600" fill="#191919">
                            ${Math.round(day.revenue)}
                          </text>
                        )}
                        <text x={x + barW / 2} y="188" textAnchor="middle" fontSize="10" fill="#858585">
                          {day.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Order Status Breakdown + Category Revenue */}
            <div className="space-y-6 lg:col-span-4">
              <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6">
                <h2 className="mb-4 font-display text-[18px] font-medium text-[#191919]">Order Status</h2>
                <div className="space-y-3">
                  {stats.statusBreakdown.map((item) => {
                    const pct = stats.totalOrders > 0 ? Math.round((item.count / stats.totalOrders) * 100) : 0;
                    return (
                      <div key={item.status}>
                        <div className="mb-1 flex justify-between text-[12px]">
                          <span className="capitalize text-[#191919]">{item.status}</span>
                          <span className="tabular-nums text-[#858585]">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#F3F3F0]">
                          <div
                            className={`h-full rounded-full ${
                              item.status === 'cancelled'
                                ? 'bg-[#B84A39]'
                                : item.status === 'delivered'
                                  ? 'bg-[#4A6B4E]'
                                  : 'bg-[#66745B]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6">
                <h2 className="mb-3 font-display text-[18px] font-medium text-[#191919]">By Category</h2>
                {stats.categoryRevenue.length === 0 ? (
                  <p className="text-[13px] text-[#858585]">No sales recorded yet.</p>
                ) : (
                  <div className="space-y-2.5 text-[13px]">
                    {stats.categoryRevenue.map((cat) => (
                      <div key={cat.category} className="flex items-center justify-between">
                        <span className="text-[#191919]">
                          {cat.category} <span className="text-[11px] text-[#858585]">({cat.units} pairs)</span>
                        </span>
                        <span className="tabular-nums font-medium">{formatMoney(cat.revenue)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Orders & Low Stock */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[18px] font-medium text-[#191919]">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="text-[12px] font-medium text-[#66745B] hover:underline"
                >
                  View all →
                </button>
              </div>
              <div className="divide-y divide-[#EAEAE7]">
                {stats.recentOrders.map((ord) => (
                  <div key={ord.orderNumber} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                    <div>
                      <p className="font-semibold text-[#191919]">#{ord.orderNumber}</p>
                      <p className="text-[12px] text-[#858585]">
                        {ord.customer.fullName} · {formatDate(ord.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums font-medium">{formatMoney(ord.total)}</span>
                      <Badge tone={statusTone(ord.status)}>{ord.status}</Badge>
                      <Button variant="outline" size="sm" onClick={() => openOrderModal(ord)}>
                        Manage
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 lg:col-span-5">
              <div className="mb-4 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#B84A39]" />
                <h2 className="font-display text-[18px] font-medium text-[#191919]">Low-Stock Alerts</h2>
              </div>
              {stats.lowStockItems.length === 0 ? (
                <p className="text-[13px] text-[#858585]">All sizes are well stocked.</p>
              ) : (
                <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1 text-[13px]">
                  {stats.lowStockItems.map((item, idx) => (
                    <div
                      key={`${item.productId}-${item.colorName}-${item.size}-${idx}`}
                      className="flex items-center justify-between rounded-[6px] border border-[#EAEAE7] bg-[#FAFAF8] px-3 py-2"
                    >
                      <div>
                        <p className="font-medium text-[#191919]">{item.productName}</p>
                        <p className="text-[11px] text-[#858585]">
                          {item.colorName} · {item.size}
                        </p>
                      </div>
                      <Badge tone={item.stock === 0 ? 'error' : 'warning'}>
                        {item.stock === 0 ? 'Sold Out' : `${item.stock} left`}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-[360px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#858585]" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search model, slug, line..."
                className="w-full rounded-[4px] border border-[#EAEAE7] bg-white py-2 pl-9 pr-3 text-[13px] focus:border-[#66745B] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {['All', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setProductCategoryFilter(cat)}
                  className={`rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
                    productCategoryFilter === cat
                      ? 'border-[#191919] bg-[#191919] text-white'
                      : 'border-[#EAEAE7] bg-white text-[#858585] hover:text-[#191919]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-[8px] border border-[#EAEAE7] bg-white">
            <table className="w-full min-w-[780px] text-left text-[13px]">
              <thead className="border-b border-[#EAEAE7] bg-[#FAFAF8] text-[11px] uppercase tracking-[0.08em] text-[#858585]">
                <tr>
                  <th className="px-4 py-3 font-medium">Model</th>
                  <th className="px-4 py-3 font-medium">Category / Line</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Colorways</th>
                  <th className="px-4 py-3 font-medium">Total Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAE7]">
                {filteredProducts.map((p) => {
                  const totalStock = totalStockOfProduct(p);
                  return (
                    <tr key={p.id} className="hover:bg-[#FAFAF8]/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.colorways[0]?.images[0] || '/images/studio-stride-olive.jpg'}
                            alt={p.name}
                            className="h-12 w-12 rounded-[4px] bg-[#F3F3F0] object-cover"
                          />
                          <div>
                            <Link
                              to={`/product/${p.slug}`}
                              className="font-semibold text-[#191919] hover:text-[#66745B] hover:underline"
                            >
                              {p.name}
                            </Link>
                            <p className="text-[11px] text-[#858585]">{p.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[#191919]">{p.category}</p>
                        <p className="text-[11px] text-[#858585]">
                          {p.collectionLine} · {p.gender}
                        </p>
                      </td>
                      <td className="px-4 py-3 tabular-nums font-medium">{formatMoney(p.price)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {p.colorways.map((c) => (
                            <span
                              key={c.name}
                              title={c.name}
                              className="h-4 w-4 rounded-full border border-[#EAEAE7]"
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                          <span className="ml-1 text-[11px] text-[#858585]">{p.colorways.length}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular-nums font-medium">{totalStock} pairs</td>
                      <td className="px-4 py-3">
                        <Badge tone={totalStock === 0 ? 'error' : totalStock < 15 ? 'warning' : 'success'}>
                          {totalStock === 0 ? 'Out of stock' : totalStock < 15 ? 'Low stock' : 'In stock'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEditModal(p)}>
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(p)}>
                            <Trash2 className="h-3.5 w-3.5 text-[#B84A39]" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-[360px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#858585]" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order #, customer, email..."
                className="w-full rounded-[4px] border border-[#EAEAE7] bg-white py-2 pl-9 pr-3 text-[13px] focus:border-[#66745B] focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {['all', ...ORDER_STAGES].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`rounded-full border px-3 py-1.5 text-[12px] capitalize transition-colors ${
                    orderStatusFilter === st
                      ? 'border-[#191919] bg-[#191919] text-white'
                      : 'border-[#EAEAE7] bg-white text-[#858585] hover:text-[#191919]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-[8px] border border-[#EAEAE7] bg-white">
            <table className="w-full min-w-[780px] text-left text-[13px]">
              <thead className="border-b border-[#EAEAE7] bg-[#FAFAF8] text-[11px] uppercase tracking-[0.08em] text-[#858585]">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Fulfillment</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAE7]">
                {filteredOrders.map((ord) => (
                  <tr key={ord.orderNumber} className="hover:bg-[#FAFAF8]/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#191919]">#{ord.orderNumber}</p>
                      <p className="text-[11px] text-[#858585]">{formatDate(ord.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#191919]">{ord.customer.fullName}</p>
                      <p className="text-[11px] text-[#858585]">{ord.customer.email}</p>
                    </td>
                    <td className="px-4 py-3 text-[#858585]">
                      {ord.items.reduce((s, i) => s + i.quantity, 0)} pair(s)
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium">{formatMoney(ord.total)}</td>
                    <td className="px-4 py-3">
                      <p className="text-[12px] uppercase text-[#191919]">{ord.paymentMethod.replace('_', ' ')}</p>
                      <p className="text-[11px] text-[#858585]">{ord.paymentStatus.replace('_', ' ')}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(ord.status)}>{ord.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openOrderModal(ord)}>
                          Manage
                        </Button>
                        <Link
                          to={`/track?order=${ord.orderNumber}`}
                          className="text-[12px] font-medium text-[#66745B] hover:underline"
                        >
                          Track →
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#858585]">
                      No orders match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS TAB */}
      {tab === 'customers' && (
        <div className="overflow-x-auto rounded-[8px] border border-[#EAEAE7] bg-white">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead className="border-b border-[#EAEAE7] bg-[#FAFAF8] text-[11px] uppercase tracking-[0.08em] text-[#858585]">
              <tr>
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Orders</th>
                <th className="px-4 py-3 font-medium">Lifetime Spend</th>
                <th className="px-4 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAE7]">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAFAF8]/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#191919]">{c.fullName}</p>
                    <p className="text-[11px] text-[#858585]">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 text-[#858585]">{c.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <Badge tone={c.role === 'admin' ? 'dark' : 'neutral'}>{c.role}</Badge>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{c.ordersCount}</td>
                  <td className="px-4 py-3 tabular-nums font-medium">{formatMoney(c.totalSpent)}</td>
                  <td className="px-4 py-3 text-[#858585]">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* INBOX TAB */}
      {tab === 'inbox' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 lg:col-span-7">
            <h2 className="mb-4 font-display text-[18px] font-medium text-[#191919]">
              Contact Messages ({messages.length})
            </h2>
            {messages.length === 0 ? (
              <p className="text-[13px] text-[#858585]">No messages received yet.</p>
            ) : (
              <div className="space-y-4">
                {messages.map((m) => (
                  <div key={m.id} className="rounded-[8px] border border-[#EAEAE7] bg-[#FAFAF8] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-semibold text-[#191919]">{m.topic}</p>
                        <p className="text-[12px] text-[#858585]">
                          {m.name} · {m.email}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#858585]">{formatDate(m.createdAt)}</span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#191919]">{m.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 lg:col-span-5">
            <div className="mb-4 flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#66745B]" />
              <h2 className="font-display text-[18px] font-medium text-[#191919]">
                Newsletter ({subscribers.length})
              </h2>
            </div>
            {subscribers.length === 0 ? (
              <p className="text-[13px] text-[#858585]">No subscribers yet.</p>
            ) : (
              <div className="divide-y divide-[#EAEAE7]">
                {subscribers.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 text-[13px]">
                    <span className="text-[#191919]">{s.email}</span>
                    <span className="text-[11px] text-[#858585]">{formatDate(s.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRODUCT CREATE / EDIT MODAL */}
      <Modal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={draft.id ? `Edit ${draft.name}` : 'Create New Footwear Model'}
        maxWidthClass="max-w-[780px]"
      >
        <form onSubmit={handleSaveProduct} className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Model Name *"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="SOLE Stride 02"
            />
            <Input
              label="Slug (optional)"
              value={draft.slug}
              onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              placeholder="sole-stride-02"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#191919]">
              Category
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value as SneakerCategory })}
                className="rounded-[4px] border border-[#EAEAE7] bg-white px-3 py-2.5 text-[13px] focus:border-[#66745B] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#191919]">
              Gender
              <select
                value={draft.gender}
                onChange={(e) => setDraft({ ...draft, gender: e.target.value as SneakerGender })}
                className="rounded-[4px] border border-[#EAEAE7] bg-white px-3 py-2.5 text-[13px] focus:border-[#66745B] focus:outline-none"
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#191919]">
              Line
              <select
                value={draft.collectionLine}
                onChange={(e) => setDraft({ ...draft, collectionLine: e.target.value as SoleCollectionLine })}
                className="rounded-[4px] border border-[#EAEAE7] bg-white px-3 py-2.5 text-[13px] focus:border-[#66745B] focus:outline-none"
              >
                {COLLECTION_LINES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label="Price (USD) *"
              type="number"
              min="1"
              step="0.01"
              value={draft.price}
              onChange={(e) => setDraft({ ...draft, price: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Badge (e.g. NEW, ICON, LIMITED)"
              value={draft.badge}
              onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
            />
            <div className="flex flex-wrap items-end gap-4 pb-2 text-[13px]">
              {(
                [
                  ['featured', 'Featured'],
                  ['newArrival', 'New Arrival'],
                  ['bestSeller', 'Best Seller'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={draft[field]}
                    onChange={(e) => setDraft({ ...draft, [field]: e.target.checked })}
                    className="h-4 w-4 accent-[#66745B]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#191919]">
            Description *
            <textarea
              rows={2}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className="rounded-[4px] border border-[#EAEAE7] bg-white px-3 py-2 text-[13px] focus:border-[#66745B] focus:outline-none"
            />
          </label>

          {/* Colorway & Per-Size Stock Editor */}
          <div className="rounded-[8px] border border-[#EAEAE7] bg-[#FAFAF8] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {draft.colorways.map((c, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveColorIdx(idx)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] ${
                      idx === activeColorIdx
                        ? 'border-[#191919] bg-[#191919] text-white'
                        : 'border-[#EAEAE7] bg-white text-[#191919]'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full border border-white/50" style={{ backgroundColor: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addColorway}>
                <Plus className="h-3 w-3" /> Add Colorway
              </Button>
            </div>

            {activeColorway && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    label="Color Name"
                    value={activeColorway.name}
                    onChange={(e) => updateActiveColorway({ name: e.target.value })}
                  />
                  <Input
                    label="Color Hex"
                    value={activeColorway.hex}
                    onChange={(e) => updateActiveColorway({ hex: e.target.value })}
                  />
                  <Input
                    label="Primary Image URL"
                    value={activeColorway.images[0] ?? ''}
                    onChange={(e) =>
                      updateActiveColorway({
                        images: [e.target.value, ...activeColorway.images.slice(1)],
                      })
                    }
                  />
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#858585]">
                    Inventory Stock by Size (Pairs)
                  </p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {US_SIZES.map((size) => (
                      <label key={size} className="flex flex-col gap-1 text-[11px] text-[#858585]">
                        <span>{size}</span>
                        <input
                          type="number"
                          min="0"
                          value={activeColorway.sizeStock[size] ?? 0}
                          onChange={(e) =>
                            updateActiveColorway({
                              sizeStock: {
                                ...activeColorway.sizeStock,
                                [size]: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                              },
                            })
                          }
                          className="rounded-[4px] border border-[#EAEAE7] bg-white px-2 py-1.5 text-[12px] tabular-nums text-[#191919] focus:border-[#66745B] focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setProductModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingProduct}>
              {draft.id ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE PRODUCT CONFIRMATION MODAL */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Footwear Model"
      >
        <p className="text-[14px] text-[#858585]">
          Are you sure you want to permanently remove <strong className="text-[#191919]">{deleteTarget?.name}</strong> and
          all of its colorway variants?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleDeleteProduct} loading={deletingProduct}>
            Delete Permanently
          </Button>
        </div>
      </Modal>

      {/* ORDER MANAGEMENT MODAL */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Manage Order #${selectedOrder.orderNumber}` : ''}
        maxWidthClass="max-w-[680px]"
      >
        {selectedOrder && (
          <div className="max-h-[75vh] space-y-5 overflow-y-auto pr-1 text-[13px]">
            <div className="grid grid-cols-1 gap-4 rounded-[8px] border border-[#EAEAE7] bg-[#FAFAF8] p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[#858585]">Customer</p>
                <p className="mt-1 font-semibold text-[#191919]">{selectedOrder.customer.fullName}</p>
                <p className="text-[#858585]">{selectedOrder.customer.email}</p>
                <p className="text-[#858585]">{selectedOrder.customer.phone}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[#858585]">Shipping Destination</p>
                <p className="mt-1 text-[#191919]">
                  {selectedOrder.shippingAddress.streetAddress}, {selectedOrder.shippingAddress.ward},{' '}
                  {selectedOrder.shippingAddress.district}, {selectedOrder.shippingAddress.province}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#858585]">Items</p>
              <div className="divide-y divide-[#EAEAE7] rounded-[8px] border border-[#EAEAE7] bg-white">
                {selectedOrder.items.map((it) => (
                  <div key={it.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="flex items-center gap-3">
                      <Package className="h-4 w-4 text-[#858585]" />
                      <div>
                        <p className="font-medium text-[#191919]">{it.name}</p>
                        <p className="text-[11px] text-[#858585]">
                          {it.colorName} · {it.size} × {it.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="tabular-nums font-medium">{formatMoney(it.price * it.quantity)}</span>
                  </div>
                ))}
                <div className="flex justify-between bg-[#FAFAF8] p-3 font-semibold">
                  <span>Order Total</span>
                  <span className="tabular-nums">{formatMoney(selectedOrder.total)} USD</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleUpdateOrderStatus} className="space-y-4 rounded-[8px] border border-[#EAEAE7] bg-white p-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#191919]">
                Update Fulfillment & Tracking
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#191919]">
                  Order Status
                  <select
                    value={nextOrderStatus}
                    onChange={(e) => setNextOrderStatus(e.target.value as OrderStage)}
                    className="rounded-[4px] border border-[#EAEAE7] bg-white px-3 py-2.5 text-[13px] capitalize focus:border-[#66745B] focus:outline-none"
                  >
                    {ORDER_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#191919]">
                  Payment Status
                  <select
                    value={nextPaymentStatus}
                    onChange={(e) => setNextPaymentStatus(e.target.value as PaymentStatus)}
                    className="rounded-[4px] border border-[#EAEAE7] bg-white px-3 py-2.5 text-[13px] focus:border-[#66745B] focus:outline-none"
                  >
                    {PAYMENT_STATUSES.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Input
                label="Tracking Timeline Note (optional)"
                value={trackingNote}
                onChange={(e) => setTrackingNote(e.target.value)}
                placeholder="e.g. Dispatched via DHL Express from District 7 hub"
              />
              <div className="flex items-center justify-between pt-1">
                <Link
                  to={`/track?order=${selectedOrder.orderNumber}`}
                  className="text-[12px] font-medium text-[#66745B] hover:underline"
                >
                  Open Public Tracking Page →
                </Link>
                <Button type="submit" size="sm" loading={savingOrder}>
                  Save Update
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
