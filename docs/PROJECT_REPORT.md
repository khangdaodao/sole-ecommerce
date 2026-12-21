# SOLE E-Commerce — Final-Term Technical Report

## 1. Project Overview

**SOLE** is a minimalist footwear e-commerce platform implementing a complete **React 19 + Express 5 + Supabase (PostgreSQL 17)** full-stack architecture. The system supports guest browsing and checkout, authenticated customer account management, real-time shipment tracking, and a role-protected Admin Operations Console for catalog CRUD, per-size inventory control, order fulfillment, and analytics.

- **Frontend URL (Local)**: `http://localhost:5173`
- **Backend API URL (Local)**: `http://localhost:4000/api`
- **Database Platform**: Supabase PostgreSQL 17 (`ap-southeast-1`, Singapore)
- **Currency & Locale**: English / USD

---

## 2. System Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend (React 19 + Vite + Tailwind v4)"]
    UI["Storefront & Admin UI\n(/, /shop, /product, /checkout, /track, /account, /admin)"]
    Ctx["StoreContext & API Client\n(Bearer JWT)"]
    UI --> Ctx
  end

  subgraph Server["Backend API (Node.js + Express 5)"]
    MW["Auth & RBAC Middleware\n(optionalAuth / requireAuth / requireAdmin)"]
    Routes["REST Routes\n(/products, /orders, /account, /admin, /newsletter, /contact)"]
    Zod["Zod Validation & Mappers"]
    MW --> Routes --> Zod
  end

  subgraph Cloud["Supabase Cloud Platform"]
    Auth["Supabase Auth (JWT)\napp_metadata.role"]
    PG["PostgreSQL 17 + RLS\n(11 Tables + Atomic RPCs)"]
    Storage["Storage Bucket\n(product-images)"]
  end

  Ctx -- "HTTP /api/* (Vite Proxy / CORS)" --> MW
  MW -- "getUser(token)" --> Auth
  Zod -- "Per-request JWT client" --> PG
  UI -- "Static / Storage images" --> Storage
```

---

## 3. Database Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
  PRODUCTS ||--o{ PRODUCT_VARIANTS : "has colorways"
  PRODUCTS ||--o{ PRODUCT_REVIEWS : "receives"
  PRODUCTS ||--o{ WISHLIST_ITEMS : "saved in"
  PRODUCTS ||--o{ ORDER_ITEMS : "referenced by"

  PROFILES ||--o{ ADDRESSES : "owns"
  PROFILES ||--o{ WISHLIST_ITEMS : "saves"
  PROFILES ||--o{ ORDERS : "places"
  PROFILES ||--o{ PRODUCT_REVIEWS : "authors"

  ORDERS ||--|{ ORDER_ITEMS : "contains"
  ORDERS ||--|{ ORDER_TRACKING_EVENTS : "logs"

  PRODUCTS {
    uuid id PK
    text slug UK
    text name
    text category
    text gender
    text collection_line
    numeric price_usd
    numeric rating
    int review_count
    text badge
    boolean is_featured
    boolean is_new_arrival
    boolean is_best_seller
    text description
    text[] details
    jsonb specs
  }

  PRODUCT_VARIANTS {
    uuid id PK
    uuid product_id FK
    text color_name
    text color_hex
    text[] image_urls
    jsonb size_stock
    text sku UK
    int sort_order
  }

  PROFILES {
    uuid id PK
    text full_name
    text email
    text phone
    text role
    timestamptz created_at
  }

  ADDRESSES {
    uuid id PK
    uuid user_id FK
    text label
    text recipient_name
    text phone
    text province
    text district
    text ward
    text street_address
    boolean is_default
  }

  WISHLIST_ITEMS {
    uuid id PK
    uuid user_id FK
    uuid product_id FK
    timestamptz created_at
  }

  PRODUCT_REVIEWS {
    uuid id PK
    uuid product_id FK
    uuid user_id FK
    text author
    text size_purchased
    int rating
    text comment
  }

  ORDERS {
    uuid id PK
    text order_number UK
    uuid user_id FK
    text customer_name
    text customer_email
    text status
    text payment_method
    text payment_status
    numeric subtotal_usd
    numeric shipping_fee_usd
    numeric discount_usd
    numeric total_usd
    text promo_code
    timestamptz created_at
  }

  ORDER_ITEMS {
    uuid id PK
    uuid order_id FK
    uuid product_id FK
    text product_name
    text color_name
    text size_us
    numeric unit_price_usd
    int quantity
  }

  ORDER_TRACKING_EVENTS {
    uuid id PK
    uuid order_id FK
    text stage
    text title
    text description
    timestamptz occurred_at
  }

  NEWSLETTER_SUBSCRIBERS {
    uuid id PK
    text email UK
    timestamptz created_at
  }

  CONTACT_MESSAGES {
    uuid id PK
    text name
    text email
    text topic
    text message
    timestamptz created_at
  }
```

---

## 4. Use Case Matrix

| Actor | Capabilities |
| --- | --- |
| **Guest** | Browse home & catalog, multi-filter/search/sort products, view product details & size guide, manage local cart & promo code, place checkout order, track order by exact reference number, subscribe to newsletter, submit contact message, register/sign in. |
| **Customer** | All Guest features **plus** persistent Supabase profile, saved address book CRUD, database-synced wishlist toggle, personal order history linked to `user_id`, password update. |
| **Administrator** | All Customer features **plus** `/admin` Console: live KPI & revenue charts, low-stock alerts, full product/colorway/size-stock CRUD, order fulfillment status & tracking timeline management, customer lifetime spend overview, contact/newsletter inbox. |

---

## 5. REST API Specification

| Method | Endpoint | Auth / Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check & Supabase configuration status |
| `GET` | `/api/products` | Public | List products with filters (`category`, `gender`, `line`, `tag`, `size`, `color`, `minPrice`, `maxPrice`, `q`, `sort`, `page`, `limit`) |
| `GET` | `/api/products/:slug` | Public | Product details (by slug or UUID) + related models |
| `POST` | `/api/orders` | Optional JWT | Atomic checkout via `create_sole_order` RPC (locks stock, calculates price server-side) |
| `GET` | `/api/orders` | `requireAuth` | Fetch logged-in user's orders |
| `GET` | `/api/orders/:orderNumber` | Public | Exact-code order tracking via `track_sole_order` RPC |
| `POST` | `/api/auth/login` | Public | Authenticate via Supabase Auth, returns JWT, refresh token, profile & wishlist |
| `POST` | `/api/auth/register` | Public | Register new customer account via Supabase Auth |
| `POST` | `/api/auth/refresh` | Public | Refresh expired JWT using refresh token |
| `POST` | `/api/auth/forgot-password` | Public | Trigger password reset email |
| `POST` | `/api/auth/change-password` | `requireAuth` | Update authenticated user's password |
| `GET` | `/api/account/profile` | `requireAuth` | Fetch profile, addresses & wishlist IDs |
| `PATCH` | `/api/account/profile` | `requireAuth` | Update full name & phone |
| `POST` | `/api/account/addresses` | `requireAuth` | Create saved shipping address |
| `DELETE` | `/api/account/addresses/:id` | `requireAuth` | Remove saved shipping address |
| `POST` | `/api/account/wishlist/toggle` | `requireAuth` | Add/remove product from wishlist |
| `POST` | `/api/newsletter` | Public | Subscribe email to newsletter |
| `POST` | `/api/contact` | Public | Submit contact/support message |
| `GET` | `/api/admin/stats` | `requireAdmin` | KPI metrics, 7-day revenue, status/category breakdowns, low-stock alerts |
| `GET` | `/api/admin/products` | `requireAdmin` | List all products with variant inventory |
| `POST` | `/api/admin/products` | `requireAdmin` | Create new product & colorway variants |
| `PATCH` | `/api/admin/products/:id` | `requireAdmin` | Update product metadata, colorways & per-size stock |
| `DELETE` | `/api/admin/products/:id` | `requireAdmin` | Delete product (cascades to variants) |
| `GET` | `/api/admin/orders` | `requireAdmin` | List/filter all orders |
| `PATCH` | `/api/admin/orders/:id/status` | `requireAdmin` | Update status/payment status & append tracking timeline event |
| `GET` | `/api/admin/customers` | `requireAdmin` | List member profiles with orders count & total spend |
| `GET` | `/api/admin/messages` | `requireAdmin` | Read contact messages & newsletter subscribers |

---

## 6. Security, Data Integrity & RLS Design

1. **Zero Client-Side Secret Exposure**: Only the publishable/anon key is used; the Express API creates a per-request Supabase client forwarding the caller's `Authorization: Bearer <token>` so PostgreSQL enforces Row Level Security on every query.
2. **RBAC via Immutable `app_metadata`**: `public.is_admin()` checks `auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'` (never user-editable `user_metadata`).
3. **Privilege Escalation Prevention**: The `profiles` UPDATE policy enforces `WITH CHECK (((select auth.uid()) = id and role = 'customer') or (select public.is_admin()))` so customers cannot promote themselves to admin.
4. **Row Level Security on All 11 Tables**: Every table in `public` has RLS enabled with explicit `TO anon, authenticated` / `TO authenticated` role targets and `(select auth.uid())` initPlan caching.
5. **Atomic Checkout (`create_sole_order` RPC)**:
   - Locks matching `product_variants` rows using `SELECT ... FOR UPDATE` to prevent race-condition overselling.
   - Verifies per-size inventory before decrementing `size_stock`.
   - Recomputes unit prices, subtotal, promo discount (`WELCOME20`), shipping fee, and order total strictly on the database server.
   - Inserts `orders`, `order_items`, and initial `order_tracking_events` inside a single PostgreSQL transaction.
6. **Least-Privilege Functions**: `public.handle_new_user()` trigger function has `EXECUTE` revoked from `public`, `anon`, and `authenticated`. `create_sole_order` and `track_sole_order` are intentionally exposed with strict validation so guests can place orders and track exact order numbers without exposing raw tables.
7. **Production Recommendation**: Enable **Leaked Password Protection** in Supabase Dashboard → *Authentication → Policies / Password Security* before deploying to real users.

---

## 7. Production Deployment Architecture

| Component | Recommended Host | Configuration |
| --- | --- | --- |
| **Database & Auth** | Supabase Cloud (`ap-southeast-1`) | Already provisioned (`sole-ecommerce`) |
| **Backend API** | Render / Railway / Fly.io | Start command: `npx tsx server/index.ts`; env vars: `PORT`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `PAYMENT_PROVIDER=demo` |
| **Frontend SPA** | Vercel / Netlify | Build command: `npm run build`, output: `dist`; configure rewrite `/api/*` → deployed Express API URL and fallback `/*` → `/index.html` |

> Note: On Node.js v24 + Windows environments, `dns.setDefaultResultOrder('ipv4first')` is applied in `server/index.ts` and `server/scripts/seed.ts` to avoid IPv6 connection timeouts against Cloudflare-fronted Supabase endpoints.
