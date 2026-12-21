export type SneakerCategory = 'Running' | 'Lifestyle' | 'Casual' | 'Trail';
export type SneakerGender = 'Men' | 'Women' | 'Unisex';
export type SoleCollectionLine = 'SOLE Run' | 'SOLE Studio' | 'SOLE Heritage' | 'SOLE Trail';
export type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'best-selling';
export type OrderStage = 'placed' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type ShippingMethod = 'standard' | 'express';
export type PaymentMethod = 'cod' | 'bank_transfer' | 'online_demo';
export type PaymentStatus = 'pending' | 'authorized_demo' | 'awaiting_transfer' | 'paid';
export type UserRole = 'customer' | 'admin';

export interface ProductColorway {
  id?: string;
  sku?: string;
  name: string;
  hex: string;
  images: string[];
  sizeStock: Record<string, number>;
}

export interface ProductReview {
  id: string;
  author: string;
  sizePurchased: string;
  rating: number;
  date: string;
  comment: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: SneakerCategory;
  gender: SneakerGender;
  collectionLine: SoleCollectionLine;
  price: number;
  rating: number;
  reviewCount: number;
  badge?: string;
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  inStock: boolean;
  description: string;
  details: string[];
  specs: {
    upper: string;
    midsole: string;
    outsole: string;
    weight: string;
    drop: string;
    origin: string;
  };
  colorways: ProductColorway[];
  reviews: ProductReview[];
}

export interface CartItem {
  id: string;
  productId: string;
  slug: string;
  name: string;
  category: SneakerCategory;
  colorName: string;
  colorHex: string;
  size: string;
  price: number;
  quantity: number;
  image: string;
}

export interface CustomerInfo {
  fullName: string;
  email: string;
  phone: string;
}

export interface ShippingAddress {
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
}

export interface TrackingEvent {
  stage: OrderStage;
  title: string;
  description: string;
  timestamp: string;
  completed: boolean;
  active: boolean;
}

export interface OrderRecord {
  id?: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStage;
  customer: CustomerInfo;
  shippingAddress: ShippingAddress;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  promoCode?: string;
  estimatedDelivery: string;
  timeline: TrackingEvent[];
}

export interface SavedAddress extends ShippingAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  isDefault: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role?: UserRole;
  avatarInitials: string;
  addresses: SavedAddress[];
}

export interface ToastItem {
  id: string;
  tone: 'success' | 'info' | 'error';
  message: string;
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  activeProducts: number;
  totalCustomers: number;
  lowStockCount: number;
  statusBreakdown: Array<{ status: OrderStage; count: number }>;
  categoryRevenue: Array<{ category: string; revenue: number; units: number }>;
  dailyRevenue: Array<{ date: string; label: string; revenue: number; orders: number }>;
  recentOrders: OrderRecord[];
  lowStockItems: Array<{
    productId: string;
    productName: string;
    colorName: string;
    size: string;
    stock: number;
  }>;
}

export interface AdminCustomer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
  ordersCount: number;
  totalSpent: number;
}

export interface AdminMessage {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
}

export interface AdminNewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}
