import { Router } from 'express';
import { z } from 'zod';
import type { OrderStage } from '../../src/types/store.ts';
import {
  mapOrderRow,
  mapProductRow,
  type DbOrderRow,
  type DbProductRow,
  type DbProfileRow,
} from '../lib/mappers.ts';
import { requireAdmin } from '../middleware/auth.ts';

export const adminRouter = Router();

adminRouter.use(requireAdmin);

const PRODUCT_SELECT = '*, product_variants(*), product_reviews(*)';
const ORDER_SELECT = '*, order_items(*), order_tracking_events(*)';

const variantSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z.string().trim().optional(),
  name: z.string().trim().min(1, 'Color name is required.'),
  hex: z.string().trim().min(4, 'Color hex is required.'),
  images: z.array(z.string().trim().min(1)).min(1, 'At least one image URL is required.'),
  sizeStock: z.record(z.string(), z.number().int().min(0)),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required.'),
  slug: z.string().trim().optional(),
  category: z.enum(['Running', 'Lifestyle', 'Casual', 'Trail']),
  gender: z.enum(['Men', 'Women', 'Unisex']),
  collectionLine: z.enum(['SOLE Run', 'SOLE Studio', 'SOLE Heritage', 'SOLE Trail']),
  price: z.number().min(1, 'Price must be greater than 0.'),
  badge: z.string().trim().nullable().optional(),
  featured: z.boolean().optional(),
  newArrival: z.boolean().optional(),
  bestSeller: z.boolean().optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.'),
  details: z.array(z.string().trim().min(1)).optional(),
  specs: z
    .object({
      upper: z.string().optional(),
      midsole: z.string().optional(),
      outsole: z.string().optional(),
      weight: z.string().optional(),
      drop: z.string().optional(),
      origin: z.string().optional(),
    })
    .optional(),
  colorways: z.array(variantSchema).min(1, 'At least one colorway is required.'),
});

const updateProductSchema = createProductSchema.partial();

const updateOrderStatusSchema = z.object({
  status: z.enum(['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
  paymentStatus: z.enum(['pending', 'authorized_demo', 'awaiting_transfer', 'paid']).optional(),
  note: z.string().trim().max(280).optional(),
});

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function toSkuToken(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const DEFAULT_STAGE_META: Record<OrderStage, { title: string; description: string }> = {
  placed: { title: 'Order Placed', description: 'Order received by SOLE Studio.' },
  confirmed: { title: 'Confirmed', description: 'Order & payment details verified.' },
  processing: { title: 'Processing', description: 'Quality inspected & packed in archival cotton dust bags.' },
  shipped: { title: 'Shipped', description: 'Handed off to courier — in transit.' },
  delivered: { title: 'Delivered', description: 'Package delivered to recipient.' },
  cancelled: { title: 'Cancelled', description: 'Order was cancelled by administrator.' },
};

adminRouter.get('/stats', async (req, res) => {
  const { supabase } = req.auth!;
  const [{ data: orderRows, error: ordErr }, { data: productRows, error: prodErr }, { data: profileRows, error: profErr }] =
    await Promise.all([
      supabase.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }),
      supabase.from('products').select(PRODUCT_SELECT),
      supabase.from('profiles').select('id', { count: 'exact' }),
    ]);

  if (ordErr || prodErr || profErr) {
    res.status(500).json({ error: ordErr?.message || prodErr?.message || profErr?.message || 'Failed to load stats.' });
    return;
  }

  const orders = ((orderRows ?? []) as DbOrderRow[]).map(mapOrderRow);
  const products = ((productRows ?? []) as DbProductRow[]).map(mapProductRow);

  const nonCancelledOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + o.total, 0);

  const stages: OrderStage[] = ['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
  const statusBreakdown = stages.map((stage) => ({
    status: stage,
    count: orders.filter((o) => o.status === stage).length,
  }));

  const categoryMap = new Map<string, { revenue: number; units: number }>();
  for (const order of nonCancelledOrders) {
    for (const item of order.items) {
      const prev = categoryMap.get(item.category) ?? { revenue: 0, units: 0 };
      categoryMap.set(item.category, {
        revenue: prev.revenue + item.price * item.quantity,
        units: prev.units + item.quantity,
      });
    }
  }
  const categoryRevenue = [...categoryMap.entries()]
    .map(([category, vals]) => ({ category, revenue: vals.revenue, units: vals.units }))
    .sort((a, b) => b.revenue - a.revenue);

  // Last 7 days daily revenue series
  const dailyMap = new Map<string, { label: string; revenue: number; orders: number }>();
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, {
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: 0,
      orders: 0,
    });
  }
  for (const order of nonCancelledOrders) {
    const key = order.createdAt.slice(0, 10);
    const entry = dailyMap.get(key);
    if (entry) {
      entry.revenue += order.total;
      entry.orders += 1;
    }
  }
  const dailyRevenue = [...dailyMap.entries()].map(([date, vals]) => ({ date, ...vals }));

  // Low stock sizes (<= 2 units)
  const lowStockItems: Array<{ productId: string; productName: string; colorName: string; size: string; stock: number }> = [];
  for (const product of products) {
    for (const colorway of product.colorways) {
      for (const [size, rawQty] of Object.entries(colorway.sizeStock)) {
        const stock = Number(rawQty) || 0;
        if (stock <= 2) {
          lowStockItems.push({
            productId: product.id,
            productName: product.name,
            colorName: colorway.name,
            size,
            stock,
          });
        }
      }
    }
  }
  lowStockItems.sort((a, b) => a.stock - b.stock);

  res.json({
    totalRevenue,
    totalOrders: orders.length,
    activeProducts: products.length,
    totalCustomers: profileRows?.length ?? 0,
    lowStockCount: lowStockItems.length,
    statusBreakdown,
    categoryRevenue,
    dailyRevenue,
    recentOrders: orders.slice(0, 6),
    lowStockItems: lowStockItems.slice(0, 12),
  });
});

adminRouter.get('/products', async (req, res) => {
  const { supabase } = req.auth!;
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false });
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ products: ((data ?? []) as DbProductRow[]).map(mapProductRow) });
});

adminRouter.post('/products', async (req, res) => {
  const parsed = createProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product payload.' });
    return;
  }

  const p = parsed.data;
  const slugBase = toSlug(p.slug || p.name) || `sole-model-${Date.now()}`;
  const { supabase } = req.auth!;

  const { data: createdProd, error: prodErr } = await supabase
    .from('products')
    .insert({
      slug: slugBase,
      name: p.name,
      category: p.category,
      gender: p.gender,
      collection_line: p.collectionLine,
      price_usd: p.price,
      badge: p.badge ? p.badge : null,
      is_featured: Boolean(p.featured),
      is_new_arrival: Boolean(p.newArrival),
      is_best_seller: Boolean(p.bestSeller),
      description: p.description,
      details: p.details ?? [],
      specs: {
        upper: p.specs?.upper ?? '',
        midsole: p.specs?.midsole ?? '',
        outsole: p.specs?.outsole ?? '',
        weight: p.specs?.weight ?? '',
        drop: p.specs?.drop ?? '',
        origin: p.specs?.origin ?? '',
      },
    })
    .select('id')
    .single();

  if (prodErr || !createdProd) {
    res.status(400).json({ error: prodErr?.message || 'Unable to create product.' });
    return;
  }

  const variantRows = p.colorways.map((c, idx) => ({
    product_id: createdProd.id,
    color_name: c.name,
    color_hex: c.hex,
    image_urls: c.images,
    size_stock: c.sizeStock,
    sku: c.sku?.trim() || `${toSkuToken(slugBase)}-${toSkuToken(c.name)}-${idx + 1}`,
    sort_order: idx,
  }));

  const { error: varErr } = await supabase.from('product_variants').insert(variantRows);
  if (varErr) {
    await supabase.from('products').delete().eq('id', createdProd.id);
    res.status(400).json({ error: varErr.message });
    return;
  }

  const { data: fullRow } = await supabase.from('products').select(PRODUCT_SELECT).eq('id', createdProd.id).single();
  res.status(201).json({ product: mapProductRow(fullRow as DbProductRow) });
});

adminRouter.patch('/products/:id', async (req, res) => {
  const parsed = updateProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product update.' });
    return;
  }

  const productId = req.params.id;
  const p = parsed.data;
  const { supabase } = req.auth!;

  const updateFields: Record<string, unknown> = {};
  if (p.name !== undefined) updateFields.name = p.name;
  if (p.slug !== undefined && p.slug.trim()) updateFields.slug = toSlug(p.slug);
  if (p.category !== undefined) updateFields.category = p.category;
  if (p.gender !== undefined) updateFields.gender = p.gender;
  if (p.collectionLine !== undefined) updateFields.collection_line = p.collectionLine;
  if (p.price !== undefined) updateFields.price_usd = p.price;
  if (p.badge !== undefined) updateFields.badge = p.badge || null;
  if (p.featured !== undefined) updateFields.is_featured = p.featured;
  if (p.newArrival !== undefined) updateFields.is_new_arrival = p.newArrival;
  if (p.bestSeller !== undefined) updateFields.is_best_seller = p.bestSeller;
  if (p.description !== undefined) updateFields.description = p.description;
  if (p.details !== undefined) updateFields.details = p.details;
  if (p.specs !== undefined) updateFields.specs = p.specs;

  if (Object.keys(updateFields).length > 0) {
    const { error } = await supabase.from('products').update(updateFields).eq('id', productId);
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
  }

  if (p.colorways) {
    const { data: prodSlugRow } = await supabase.from('products').select('slug').eq('id', productId).single();
    const prodSlug = prodSlugRow?.slug ?? productId.slice(0, 8);

    for (let idx = 0; idx < p.colorways.length; idx++) {
      const c = p.colorways[idx];
      if (c.id) {
        const { error } = await supabase
          .from('product_variants')
          .update({
            color_name: c.name,
            color_hex: c.hex,
            image_urls: c.images,
            size_stock: c.sizeStock,
            sort_order: idx,
          })
          .eq('id', c.id)
          .eq('product_id', productId);
        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
      } else {
        const sku = c.sku?.trim() || `${toSkuToken(prodSlug)}-${toSkuToken(c.name)}-${Date.now().toString().slice(-4)}`;
        const { error } = await supabase.from('product_variants').insert({
          product_id: productId,
          color_name: c.name,
          color_hex: c.hex,
          image_urls: c.images,
          size_stock: c.sizeStock,
          sku,
          sort_order: idx,
        });
        if (error) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
    }
  }

  const { data: fullRow, error: fetchErr } = await supabase.from('products').select(PRODUCT_SELECT).eq('id', productId).single();
  if (fetchErr || !fullRow) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  res.json({ product: mapProductRow(fullRow as DbProductRow) });
});

adminRouter.delete('/products/:id', async (req, res) => {
  const { supabase } = req.auth!;
  const { error } = await supabase.from('products').delete().eq('id', req.params.id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ deleted: true, id: req.params.id });
});

adminRouter.get('/orders', async (req, res) => {
  const { supabase } = req.auth!;
  const { status, q } = req.query as { status?: string; q?: string };

  let query = supabase.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false });
  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  let orders = ((data ?? []) as DbOrderRow[]).map(mapOrderRow);
  if (q?.trim()) {
    const term = q.trim().toLowerCase();
    orders = orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(term) ||
        o.customer.fullName.toLowerCase().includes(term) ||
        o.customer.email.toLowerCase().includes(term)
    );
  }

  res.json({ orders });
});

adminRouter.patch('/orders/:id/status', async (req, res) => {
  const parsed = updateOrderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid status update.' });
    return;
  }

  const { supabase } = req.auth!;
  const orderId = req.params.id;
  const { status, paymentStatus, note } = parsed.data;

  const updateData: Record<string, unknown> = { status };
  if (paymentStatus) updateData.payment_status = paymentStatus;
  if (status === 'delivered' && !paymentStatus) updateData.payment_status = 'paid';
  if (status === 'delivered') updateData.estimated_delivery = 'Delivered';

  const { error: updateErr } = await supabase.from('orders').update(updateData).eq('id', orderId);
  if (updateErr) {
    res.status(400).json({ error: updateErr.message });
    return;
  }

  const meta = DEFAULT_STAGE_META[status];
  await supabase.from('order_tracking_events').insert({
    order_id: orderId,
    stage: status,
    title: meta.title,
    description: note?.trim() || meta.description,
    occurred_at: new Date().toISOString(),
  });

  const { data: fullOrder, error: fetchErr } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('id', orderId)
    .single();

  if (fetchErr || !fullOrder) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  res.json({ order: mapOrderRow(fullOrder as DbOrderRow) });
});

adminRouter.get('/customers', async (req, res) => {
  const { supabase } = req.auth!;
  const [{ data: profiles, error: profErr }, { data: orders, error: ordErr }] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('orders').select('user_id, total_usd, status'),
  ]);

  if (profErr || ordErr) {
    res.status(500).json({ error: profErr?.message || ordErr?.message || 'Unable to load customers.' });
    return;
  }

  const statsMap = new Map<string, { count: number; spent: number }>();
  for (const o of (orders ?? []) as Array<{ user_id: string | null; total_usd: number | string; status: string }>) {
    if (!o.user_id || o.status === 'cancelled') continue;
    const prev = statsMap.get(o.user_id) ?? { count: 0, spent: 0 };
    statsMap.set(o.user_id, { count: prev.count + 1, spent: prev.spent + Number(o.total_usd) });
  }

  const customers = ((profiles ?? []) as DbProfileRow[]).map((p) => {
    const stat = statsMap.get(p.id) ?? { count: 0, spent: 0 };
    return {
      id: p.id,
      fullName: p.full_name,
      email: p.email,
      phone: p.phone ?? '',
      role: p.role === 'admin' ? 'admin' : 'customer',
      createdAt: p.created_at ?? '',
      ordersCount: stat.count,
      totalSpent: stat.spent,
    };
  });

  res.json({ customers });
});

adminRouter.get('/messages', async (req, res) => {
  const { supabase } = req.auth!;
  const [{ data: messages, error: msgErr }, { data: subscribers, error: subErr }] = await Promise.all([
    supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
    supabase.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }),
  ]);

  if (msgErr || subErr) {
    res.status(500).json({ error: msgErr?.message || subErr?.message || 'Unable to load inbox.' });
    return;
  }

  res.json({
    messages: ((messages ?? []) as Array<{ id: string; name: string; email: string; topic: string; message: string; created_at: string }>).map(
      (m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        topic: m.topic,
        message: m.message,
        createdAt: m.created_at,
      })
    ),
    subscribers: ((subscribers ?? []) as Array<{ id: string; email: string; created_at: string }>).map((s) => ({
      id: s.id,
      email: s.email,
      createdAt: s.created_at,
    })),
  });
});
