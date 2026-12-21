import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { isSupabaseConfigured } from './lib/supabase.ts';
import { accountRouter } from './routes/account.ts';
import { adminRouter } from './routes/admin.ts';
import { marketingRouter } from './routes/marketing.ts';
import { ordersRouter } from './routes/orders.ts';
import { productsRouter } from './routes/products.ts';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'sole-ecommerce-api',
    supabaseConfigured: isSupabaseConfigured(),
    paymentMode: process.env.PAYMENT_PROVIDER || 'demo',
  });
});

app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);
app.use('/api', accountRouter);
app.use('/api', marketingRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  res.status(500).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`SOLE Express API listening on http://localhost:${PORT} (supabase=${isSupabaseConfigured()})`);
});
