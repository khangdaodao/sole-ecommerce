import type {
  OrderRecord,
  OrderStage,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductColorway,
  ProductReview,
  SavedAddress,
  ShippingMethod,
  SneakerCategory,
  SneakerGender,
  SoleCollectionLine,
  TrackingEvent,
  UserProfile,
  UserRole,
} from '../../src/types/store.ts';

export interface DbProductVariant {
  id: string;
  product_id: string;
  color_name: string;
  color_hex: string;
  image_urls: string[];
  size_stock: Record<string, number>;
  sku: string;
  sort_order?: number;
}

export interface DbProductReview {
  id: string;
  product_id: string;
  user_id?: string | null;
  author: string;
  size_purchased: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  gender: string;
  collection_line: string;
  price_usd: number | string;
  rating: number | string;
  review_count: number;
  badge: string | null;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  description: string;
  details: string[];
  specs: Partial<Product['specs']> | null;
  created_at?: string;
  product_variants?: DbProductVariant[];
  product_reviews?: DbProductReview[];
}

export interface DbOrderItem {
  id?: string;
  order_id?: string;
  product_id?: string | null;
  product_slug?: string;
  product_name: string;
  product_category?: string;
  color_name: string;
  color_hex?: string;
  size_us: string;
  unit_price_usd: number | string;
  quantity: number;
  image_url: string;
}

export interface DbTrackingEvent {
  id?: string;
  order_id?: string;
  stage: OrderStage;
  title: string;
  description: string;
  occurred_at: string;
}

export interface DbOrderRow {
  id: string;
  order_number: string;
  user_id?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_province: string;
  shipping_district: string;
  shipping_ward: string;
  shipping_address: string;
  shipping_method: string;
  payment_method: string;
  payment_status: string;
  status: string;
  subtotal_usd: number | string;
  shipping_fee_usd: number | string;
  discount_usd: number | string;
  total_usd: number | string;
  promo_code?: string | null;
  estimated_delivery?: string | null;
  created_at: string;
  order_items?: DbOrderItem[];
  order_tracking_events?: DbTrackingEvent[];
}

export interface DbAddressRow {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street_address: string;
  is_default: boolean;
}

export interface DbProfileRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
  created_at?: string;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatEventTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Pending';
  const dayPart = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const timePart = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${dayPart} · ${timePart}`;
}

export function buildInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SL';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function mapProductRow(row: DbProductRow): Product {
  const variants = [...(row.product_variants ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const colorways: ProductColorway[] = variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    name: v.color_name,
    hex: v.color_hex,
    images: Array.isArray(v.image_urls) ? v.image_urls : [],
    sizeStock: v.size_stock ?? {},
  }));

  const totalUnits = colorways.reduce(
    (sum, c) => sum + Object.values(c.sizeStock).reduce((s, qty) => s + (Number(qty) || 0), 0),
    0
  );

  const reviews: ProductReview[] = [...(row.product_reviews ?? [])]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((r) => ({
      id: r.id,
      author: r.author,
      sizePurchased: r.size_purchased,
      rating: r.rating,
      date: formatShortDate(r.created_at),
      comment: r.comment,
    }));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category as SneakerCategory,
    gender: row.gender as SneakerGender,
    collectionLine: row.collection_line as SoleCollectionLine,
    price: Number(row.price_usd),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    badge: row.badge ?? undefined,
    featured: row.is_featured,
    newArrival: row.is_new_arrival,
    bestSeller: row.is_best_seller,
    inStock: totalUnits > 0,
    description: row.description,
    details: Array.isArray(row.details) ? row.details : [],
    specs: {
      upper: row.specs?.upper ?? '',
      midsole: row.specs?.midsole ?? '',
      outsole: row.specs?.outsole ?? '',
      weight: row.specs?.weight ?? '',
      drop: row.specs?.drop ?? '',
      origin: row.specs?.origin ?? '',
    },
    colorways,
    reviews,
  };
}

const STAGE_DEFS: Array<{ stage: Exclude<OrderStage, 'cancelled'>; title: string; fallbackDesc: string }> = [
  { stage: 'placed', title: 'Order Placed', fallbackDesc: 'Order submitted online.' },
  { stage: 'confirmed', title: 'Confirmed', fallbackDesc: 'Order & payment details verified.' },
  { stage: 'processing', title: 'Processing', fallbackDesc: 'Preparing archival packaging.' },
  { stage: 'shipped', title: 'Shipped', fallbackDesc: 'Courier handoff pending.' },
  { stage: 'delivered', title: 'Delivered', fallbackDesc: 'Awaiting delivery.' },
];

export function mapOrderRow(row: DbOrderRow): OrderRecord {
  const events = [...(row.order_tracking_events ?? [])].sort(
    (a, b) => new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime()
  );
  const eventsByStage = new Map<OrderStage, DbTrackingEvent>();
  for (const ev of events) {
    eventsByStage.set(ev.stage, ev);
  }

  const currentStatus = row.status as OrderStage;
  const activeIndex = STAGE_DEFS.findIndex((s) => s.stage === currentStatus);

  let timeline: TrackingEvent[];
  if (currentStatus === 'cancelled') {
    timeline = STAGE_DEFS.map((def) => {
      const ev = eventsByStage.get(def.stage);
      return {
        stage: def.stage,
        title: ev?.title ?? def.title,
        description: ev?.description ?? def.fallbackDesc,
        timestamp: ev ? formatEventTimestamp(ev.occurred_at) : '—',
        completed: Boolean(ev),
        active: false,
      };
    });
    const cancelEv = eventsByStage.get('cancelled');
    timeline.push({
      stage: 'cancelled',
      title: cancelEv?.title ?? 'Cancelled',
      description: cancelEv?.description ?? 'This order was cancelled by SOLE Studio.',
      timestamp: cancelEv ? formatEventTimestamp(cancelEv.occurred_at) : 'Cancelled',
      completed: true,
      active: true,
    });
  } else {
    timeline = STAGE_DEFS.map((def, idx) => {
      const ev = eventsByStage.get(def.stage);
      const completed = activeIndex >= 0 ? idx <= activeIndex : Boolean(ev);
      const active = activeIndex === idx;
      return {
        stage: def.stage,
        title: ev?.title ?? def.title,
        description: ev?.description ?? def.fallbackDesc,
        timestamp: ev ? formatEventTimestamp(ev.occurred_at) : 'Pending',
        completed,
        active,
      };
    });
  }

  const items = (row.order_items ?? []).map((it, idx) => ({
    id: it.id ?? `${row.id}-${idx}`,
    productId: it.product_id ?? '',
    slug: it.product_slug ?? '',
    name: it.product_name,
    category: (it.product_category ?? 'Lifestyle') as SneakerCategory,
    colorName: it.color_name,
    colorHex: it.color_hex ?? '#191919',
    size: it.size_us,
    price: Number(it.unit_price_usd),
    quantity: Number(it.quantity),
    image: it.image_url,
  }));

  return {
    id: row.id,
    orderNumber: row.order_number,
    createdAt: row.created_at,
    status: currentStatus,
    customer: {
      fullName: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone,
    },
    shippingAddress: {
      province: row.shipping_province,
      district: row.shipping_district,
      ward: row.shipping_ward,
      streetAddress: row.shipping_address,
    },
    shippingMethod: row.shipping_method as ShippingMethod,
    paymentMethod: row.payment_method as PaymentMethod,
    paymentStatus: row.payment_status as PaymentStatus,
    items,
    subtotal: Number(row.subtotal_usd),
    shippingFee: Number(row.shipping_fee_usd),
    discount: Number(row.discount_usd),
    total: Number(row.total_usd),
    promoCode: row.promo_code ?? undefined,
    estimatedDelivery: row.estimated_delivery ?? (row.shipping_method === 'express' ? '1–2 business days' : '3–5 business days'),
    timeline,
  };
}

export function mapAddressRow(row: DbAddressRow): SavedAddress {
  return {
    id: row.id,
    label: row.label,
    recipientName: row.recipient_name,
    phone: row.phone,
    province: row.province,
    district: row.district,
    ward: row.ward,
    streetAddress: row.street_address,
    isDefault: row.is_default,
  };
}

export function mapProfileRow(profile: DbProfileRow, addresses: DbAddressRow[] = [], roleOverride?: UserRole): UserProfile {
  const fullName = profile.full_name || profile.email.split('@')[0] || 'SOLE Member';
  return {
    id: profile.id,
    fullName,
    email: profile.email,
    phone: profile.phone ?? '',
    role: roleOverride ?? (profile.role === 'admin' ? 'admin' : 'customer'),
    avatarInitials: buildInitials(fullName),
    addresses: addresses.map(mapAddressRow),
  };
}
