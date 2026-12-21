import { Router } from 'express';
import { z } from 'zod';
import { mapOrderRow, type DbOrderRow } from '../lib/mappers.ts';
import { getPublicSupabase } from '../lib/supabase.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';

export const ordersRouter = Router();

const ORDER_SELECT = '*, order_items(*), order_tracking_events(*)';

const createOrderSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2, 'Full name is required.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    phone: z.string().trim().min(7, 'Phone number must be at least 7 digits.'),
  }),
  shippingAddress: z.object({
    province: z.string().trim().min(2, 'Province / City is required.'),
    district: z.string().trim().min(2, 'District is required.'),
    ward: z.string().trim().min(2, 'Ward is required.'),
    streetAddress: z.string().trim().min(4, 'Detailed street address is required.'),
  }),
  shippingMethod: z.enum(['standard', 'express']),
  paymentMethod: z.enum(['cod', 'bank_transfer', 'online_demo']),
  promoCode: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        colorName: z.string().min(1),
        size: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Your shopping bag is empty.'),
});

ordersRouter.get('/', requireAuth, async (req, res) => {
  const { supabase, userId } = req.auth!;
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.json({ orders: ((data ?? []) as DbOrderRow[]).map(mapOrderRow) });
});

ordersRouter.get('/:orderNumber', async (req, res) => {
  const code = req.params.orderNumber.replace(/^#/, '').trim().toUpperCase();
  const supabase = getPublicSupabase();

  const { data, error } = await supabase.rpc('track_sole_order', {
    p_order_number: code,
  });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  if (!data) {
    res.status(404).json({ error: `Order #${code} was not found. Try SL-2026-8492.` });
    return;
  }

  res.json({ order: mapOrderRow(data as DbOrderRow) });
});

ordersRouter.post('/', optionalAuth, async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid order submission.',
      issues: parsed.error.issues,
    });
    return;
  }

  const { customer, shippingAddress, shippingMethod, paymentMethod, promoCode, items } = parsed.data;
  const supabase = req.auth?.supabase ?? getPublicSupabase();

  const { data, error } = await supabase.rpc('create_sole_order', {
    p_customer: customer,
    p_shipping_address: shippingAddress,
    p_shipping_method: shippingMethod,
    p_payment_method: paymentMethod,
    p_promo_code: promoCode ?? '',
    p_items: items,
  });

  if (error) {
    const isClientError = /insufficient stock|does not exist|invalid|empty|unavailable/i.test(error.message);
    res.status(isClientError ? 400 : 500).json({ error: error.message });
    return;
  }

  res.status(201).json({ order: mapOrderRow(data as DbOrderRow) });
});
