import { Router } from 'express';
import type { SortOption } from '../../src/types/store.ts';
import { mapProductRow, type DbProductRow } from '../lib/mappers.ts';
import { getPublicSupabase } from '../lib/supabase.ts';

export const productsRouter = Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRODUCT_SELECT = '*, product_variants(*), product_reviews(*)';

productsRouter.get('/', async (req, res) => {
  const {
    category,
    gender,
    size,
    color,
    line,
    inStock,
    minPrice,
    maxPrice,
    q,
    sort = 'featured',
    page = '1',
    limit = '12',
    tag,
  } = req.query as Record<string, string | undefined>;

  const supabase = getPublicSupabase();
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: true });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  let list = (data as DbProductRow[]).map(mapProductRow);

  if (tag === 'new-arrivals') {
    list = list.filter((p) => p.newArrival);
  } else if (tag === 'best-sellers') {
    list = list.filter((p) => p.bestSeller);
  } else if (tag === 'featured') {
    list = list.filter((p) => p.featured);
  }

  if (category && category !== 'All') {
    const cats = category.split(',').map((s) => s.trim().toLowerCase());
    list = list.filter((p) => cats.includes(p.category.toLowerCase()));
  }
  if (gender && gender !== 'All') {
    const genders = gender.split(',').map((s) => s.trim().toLowerCase());
    list = list.filter((p) => genders.includes(p.gender.toLowerCase()) || p.gender === 'Unisex');
  }
  if (line && line !== 'All') {
    const lines = line.split(',').map((s) => s.trim().toLowerCase());
    list = list.filter((p) => lines.includes(p.collectionLine.toLowerCase()));
  }
  if (inStock === 'true') {
    list = list.filter((p) => p.inStock);
  }
  if (size) {
    list = list.filter((p) => p.colorways.some((c) => (c.sizeStock[size] ?? 0) > 0));
  }
  if (color) {
    const targetColor = color.trim().toLowerCase();
    list = list.filter((p) => p.colorways.some((c) => c.name.toLowerCase().includes(targetColor)));
  }
  if (minPrice) {
    const min = Number(minPrice);
    if (!Number.isNaN(min)) list = list.filter((p) => p.price >= min);
  }
  if (maxPrice) {
    const max = Number(maxPrice);
    if (!Number.isNaN(max)) list = list.filter((p) => p.price <= max);
  }
  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        p.collectionLine.toLowerCase().includes(term) ||
        p.colorways.some((c) => c.name.toLowerCase().includes(term))
    );
  }

  const sortMode = sort as SortOption;
  switch (sortMode) {
    case 'price-asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'newest':
      list.sort((a, b) => Number(Boolean(b.newArrival)) - Number(Boolean(a.newArrival)));
      break;
    case 'best-selling':
      list.sort((a, b) => b.reviewCount - a.reviewCount);
      break;
    default:
      list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const pageSize = Math.max(1, Math.min(50, Number.parseInt(limit, 10) || 12));
  const total = list.length;
  const start = (pageNum - 1) * pageSize;
  const items = list.slice(start, start + pageSize);

  res.json({
    items,
    total,
    page: pageNum,
    limit: pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

productsRouter.get('/:slug', async (req, res) => {
  const key = req.params.slug.trim();
  const supabase = getPublicSupabase();

  let query = supabase.from('products').select(PRODUCT_SELECT);
  query = UUID_REGEX.test(key) ? query.eq('id', key) : query.eq('slug', key);

  const { data: row, error } = await query.maybeSingle();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  if (!row) {
    res.status(404).json({ error: 'Footwear model not found.' });
    return;
  }

  const product = mapProductRow(row as DbProductRow);
  const { data: relatedRows } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .neq('id', product.id)
    .limit(4);

  const related = ((relatedRows ?? []) as DbProductRow[]).map(mapProductRow);
  res.json({ product, related });
});
