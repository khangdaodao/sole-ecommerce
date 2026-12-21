import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { CATALOG_PRODUCTS, DEFAULT_PROFILE, SEEDED_ORDERS } from '../../src/data/catalog.ts';

function slugifyToken(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function seed() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!url || !serviceKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`Seeding ${CATALOG_PRODUCTS.length} products into ${url}...`);

  const productIdBySlug = new Map<string, string>();

  for (const p of CATALOG_PRODUCTS) {
    const { data: productRow, error: prodErr } = await supabase
      .from('products')
      .upsert(
        {
          slug: p.slug,
          name: p.name,
          category: p.category,
          gender: p.gender,
          collection_line: p.collectionLine,
          price_usd: p.price,
          rating: p.rating,
          review_count: p.reviewCount,
          badge: p.badge ?? null,
          is_featured: Boolean(p.featured),
          is_new_arrival: Boolean(p.newArrival),
          is_best_seller: Boolean(p.bestSeller),
          description: p.description,
          details: p.details,
          specs: p.specs,
        },
        { onConflict: 'slug' }
      )
      .select('id, slug')
      .single();

    if (prodErr) throw prodErr;
    productIdBySlug.set(productRow.slug, productRow.id);

    for (let i = 0; i < p.colorways.length; i++) {
      const c = p.colorways[i];
      const sku = `${slugifyToken(p.slug)}-${slugifyToken(c.name)}`;
      const { error: varErr } = await supabase.from('product_variants').upsert(
        {
          product_id: productRow.id,
          color_name: c.name,
          color_hex: c.hex,
          image_urls: c.images,
          size_stock: c.sizeStock,
          sku,
          sort_order: i,
        },
        { onConflict: 'sku' }
      );
      if (varErr) throw varErr;
    }

    const { count: existingReviews } = await supabase
      .from('product_reviews')
      .select('id', { count: 'exact', head: true })
      .eq('product_id', productRow.id);

    if ((existingReviews ?? 0) === 0 && p.reviews.length > 0) {
      const { error: revErr } = await supabase.from('product_reviews').insert(
        p.reviews.map((r) => ({
          product_id: productRow.id,
          author: r.author,
          size_purchased: r.sizePurchased,
          rating: r.rating,
          comment: r.comment,
        }))
      );
      if (revErr) throw revErr;
    }
  }

  console.log('Catalog seeded successfully.');
  console.log(`Reference profile: ${DEFAULT_PROFILE.email} | Sample orders: ${SEEDED_ORDERS.map((o) => o.orderNumber).join(', ')}`);
  console.log('Note: Demo auth users & historical orders can be seeded via SQL (supabase/seed.sql) or Supabase Dashboard.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
