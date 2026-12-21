import { Router } from 'express';
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserRole } from '../../src/types/store.ts';
import {
  mapAddressRow,
  mapProfileRow,
  type DbAddressRow,
  type DbProfileRow,
} from '../lib/mappers.ts';
import { getAuthSupabase, getPublicSupabase } from '../lib/supabase.ts';
import { requireAuth } from '../middleware/auth.ts';

export const accountRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

const addressSchema = z.object({
  label: z.string().trim().min(1, 'Label is required.').default('Additional Address'),
  recipientName: z.string().trim().min(2, 'Recipient name is required.'),
  phone: z.string().trim().min(7, 'Phone number is required.'),
  province: z.string().trim().min(2, 'Province / City is required.'),
  district: z.string().trim().min(2, 'District is required.'),
  ward: z.string().trim().min(2, 'Ward is required.'),
  streetAddress: z.string().trim().min(4, 'Street address is required.'),
});

async function loadAccountBundle(
  supabase: SupabaseClient,
  userId: string,
  fallbackEmail: string,
  role: UserRole
) {
  const [{ data: profileRow }, { data: addressRows }, { data: wishlistRows }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('addresses').select('*').eq('user_id', userId).order('is_default', { ascending: false }).order('created_at', { ascending: true }),
    supabase.from('wishlist_items').select('product_id').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  const effectiveProfile: DbProfileRow = (profileRow as DbProfileRow | null) ?? {
    id: userId,
    full_name: fallbackEmail.split('@')[0] || 'SOLE Member',
    email: fallbackEmail,
    phone: '',
    role,
  };

  return {
    user: mapProfileRow(effectiveProfile, (addressRows ?? []) as DbAddressRow[], role),
    wishlistIds: ((wishlistRows ?? []) as Array<{ product_id: string }>).map((w) => w.product_id),
  };
}

accountRouter.post('/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid credentials.' });
    return;
  }

  const supabase = getPublicSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.session || !data.user) {
    res.status(401).json({ error: error?.message || 'Invalid email or password.' });
    return;
  }

  const role: UserRole = data.user.app_metadata?.role === 'admin' ? 'admin' : 'customer';
  const userSupabase = getAuthSupabase(data.session.access_token);
  const { user, wishlistIds } = await loadAccountBundle(userSupabase, data.user.id, data.user.email ?? parsed.data.email, role);

  res.json({
    token: data.session.access_token,
    refreshToken: data.session.refresh_token,
    user,
    wishlistIds,
  });
});

accountRouter.post('/auth/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid registration data.' });
    return;
  }

  const supabase = getPublicSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
    },
  });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (!data.session || !data.user) {
    res.status(201).json({
      requiresEmailConfirmation: true,
      message: `Account created for ${parsed.data.email}. Please check your email inbox to confirm before signing in.`,
    });
    return;
  }

  const role: UserRole = data.user.app_metadata?.role === 'admin' ? 'admin' : 'customer';
  const userSupabase = getAuthSupabase(data.session.access_token);
  const { user, wishlistIds } = await loadAccountBundle(userSupabase, data.user.id, data.user.email ?? parsed.data.email, role);

  res.status(201).json({
    token: data.session.access_token,
    refreshToken: data.session.refresh_token,
    user,
    wishlistIds,
  });
});

accountRouter.post('/auth/refresh', async (req, res) => {
  const parsed = z.object({ refreshToken: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Refresh token is required.' });
    return;
  }

  const supabase = getPublicSupabase();
  const { data, error } = await supabase.auth.refreshSession({
    refresh_token: parsed.data.refreshToken,
  });

  if (error || !data.session || !data.user) {
    res.status(401).json({ error: error?.message || 'Unable to refresh session.' });
    return;
  }

  const role: UserRole = data.user.app_metadata?.role === 'admin' ? 'admin' : 'customer';
  const userSupabase = getAuthSupabase(data.session.access_token);
  const { user, wishlistIds } = await loadAccountBundle(userSupabase, data.user.id, data.user.email ?? '', role);

  res.json({
    token: data.session.access_token,
    refreshToken: data.session.refresh_token,
    user,
    wishlistIds,
  });
});

accountRouter.post('/auth/forgot-password', async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email('Enter a valid email address.') }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid email.' });
    return;
  }
  const supabase = getPublicSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }
  res.json({ message: `Password reset instructions dispatched to ${parsed.data.email}.` });
});

accountRouter.post('/auth/change-password', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid password.' });
    return;
  }

  const { error } = await req.auth!.supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ message: 'Your password has been updated cleanly.' });
});

accountRouter.get('/account/profile', requireAuth, async (req, res) => {
  const { supabase, userId, email, role } = req.auth!;
  const bundle = await loadAccountBundle(supabase, userId, email, role);
  res.json({ profile: bundle.user, wishlistIds: bundle.wishlistIds });
});

accountRouter.patch('/account/profile', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      fullName: z.string().trim().min(2, 'Full name is required.'),
      phone: z.string().trim().max(32),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile update.' });
    return;
  }

  const { supabase, userId, email, role } = req.auth!;
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
    })
    .eq('id', userId);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const bundle = await loadAccountBundle(supabase, userId, email, role);
  res.json({ profile: bundle.user, wishlistIds: bundle.wishlistIds });
});

accountRouter.post('/account/addresses', requireAuth, async (req, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid address.' });
    return;
  }

  const { supabase, userId } = req.auth!;
  const { count } = await supabase
    .from('addresses')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);

  const { error } = await supabase.from('addresses').insert({
    user_id: userId,
    label: parsed.data.label,
    recipient_name: parsed.data.recipientName,
    phone: parsed.data.phone,
    province: parsed.data.province,
    district: parsed.data.district,
    ward: parsed.data.ward,
    street_address: parsed.data.streetAddress,
    is_default: (count ?? 0) === 0,
  });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const { data: rows } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  res.status(201).json({ addresses: ((rows ?? []) as DbAddressRow[]).map(mapAddressRow) });
});

accountRouter.delete('/account/addresses/:id', requireAuth, async (req, res) => {
  const { supabase, userId } = req.auth!;
  const { error } = await supabase.from('addresses').delete().eq('id', req.params.id).eq('user_id', userId);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const { data: rows } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: true });

  res.json({ addresses: ((rows ?? []) as DbAddressRow[]).map(mapAddressRow) });
});

accountRouter.post('/account/wishlist/toggle', requireAuth, async (req, res) => {
  const parsed = z.object({ productId: z.string().uuid('Invalid product ID.') }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid product ID.' });
    return;
  }

  const { supabase, userId } = req.auth!;
  const { data: existing } = await supabase
    .from('wishlist_items')
    .select('id')
    .eq('user_id', userId)
    .eq('product_id', parsed.data.productId)
    .maybeSingle();

  let added = false;
  if (existing) {
    const { error } = await supabase.from('wishlist_items').delete().eq('id', existing.id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
  } else {
    const { error } = await supabase.from('wishlist_items').insert({
      user_id: userId,
      product_id: parsed.data.productId,
    });
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    added = true;
  }

  const { data: rows } = await supabase
    .from('wishlist_items')
    .select('product_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  res.json({
    added,
    wishlistIds: ((rows ?? []) as Array<{ product_id: string }>).map((w) => w.product_id),
  });
});
