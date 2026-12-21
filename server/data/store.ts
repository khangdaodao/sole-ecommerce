import { CATALOG_PRODUCTS, DEFAULT_PROFILE, SEEDED_ORDERS } from '../../src/data/catalog.ts';
import type { OrderRecord, Product, UserProfile } from '../../src/types/store.ts';

export const storeState: {
  products: Product[];
  orders: OrderRecord[];
  profile: UserProfile;
  wishlistIds: string[];
  newsletterEmails: string[];
  contactMessages: Array<{ id: string; name: string; email: string; topic: string; message: string; createdAt: string }>;
} = {
  products: structuredClone(CATALOG_PRODUCTS),
  orders: structuredClone(SEEDED_ORDERS),
  profile: structuredClone(DEFAULT_PROFILE),
  wishlistIds: ['sole-stride-01', 'sole-atelier-low', 'sole-tempo-knit'],
  newsletterEmails: [],
  contactMessages: [],
};
