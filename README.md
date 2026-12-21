# SOLE — Minimalist Sneaker E-Commerce Platform

A full-stack e-commerce web application built with **React 19 + TypeScript + Vite**, **Express 5**, and **Supabase (PostgreSQL + Auth + Row Level Security)**.

Developed as a final-term web development project showcasing clean minimalist storefront UX, atomic server-side checkout with inventory locking, JWT-based RBAC authentication, and an integrated operations **Admin Console** (`/admin`).

---

## Key Features

### Customer Storefront
- **Editorial Home Page (`/`)** — Hero showcase, curated collections, new arrivals, best sellers, and brand story.
- **Catalog & Filtering (`/shop`)** — Filter by category, gender, collection line, size (US 7–12), color, price range, availability, search query, sorting, and pagination backed by live Supabase queries.
- **Product Detail (`/product/:slug`)** — Interactive colorway gallery, real-time per-size stock checks, size guide modal, specifications, reviews, and related models.
- **Shopping Bag & Drawer (`/cart`)** — Persistent cart state, quantity controls, and promo code validation (`WELCOME20` = \$20 off).
- **Multi-Step Checkout (`/checkout`)** — Zod-validated customer/shipping/payment steps (COD, Bank Transfer, Demo Online Simulation) wired to the atomic PostgreSQL RPC `create_sole_order`.
- **Live Order Tracking (`/track`)** — Lookup any order reference (`SL-2026-xxxx`) to view real-time 5-stage fulfillment progress synced with Admin updates.
- **Member Account (`/account`, `/auth`)** — Supabase Auth sign-in/register/forgot-password, profile editor, saved address book CRUD, order history, database-backed wishlist, and password change.

### Admin Operations Console (`/admin`)
- **Role-Protected Access** — Enforced both in the UI and on every `/api/admin/*` route via JWT `app_metadata.role === 'admin'` and PostgreSQL RLS policies.
- **Overview & Analytics** — Total revenue, orders, active models, registered users, 7-day SVG revenue bar chart, order status distribution, category breakdown, recent orders, and low-stock size alerts (≤ 2 pairs).
- **Product & Inventory CRUD** — Create, edit, and delete footwear models, manage multiple colorways, and edit stock counts per US size (7–12).
- **Order Fulfillment** — Filter/search orders, inspect line items & shipping destination, update order/payment status, and append live tracking timeline notes.
- **Customers & Inbox** — Review registered members (orders count & lifetime spend), contact form messages, and newsletter subscribers.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, React Router v7, Lucide Icons |
| **Backend API** | Node.js, Express 5, Zod validation, `tsx` |
| **Database & Auth** | Supabase (PostgreSQL 17, Supabase Auth JWT, Row Level Security, PL/pgSQL RPC) |
| **Tooling** | `concurrently`, `oxlint`, `dotenv` |

---

## Project Structure

```text
.
├── docs/
│   └── PROJECT_REPORT.md      # Architecture, ERD, Use Cases, API spec, Security & Deploy guide
├── public/images/             # Product & editorial photography
├── server/
│   ├── index.ts               # Express API entrypoint (port 4000)
│   ├── lib/
│   │   ├── supabase.ts        # Public & per-request JWT Supabase clients
│   │   └── mappers.ts         # Typed DB row -> API domain mappers
│   ├── middleware/
│   │   └── auth.ts            # optionalAuth, requireAuth, requireAdmin (RBAC)
│   ├── routes/
│   │   ├── products.ts        # Catalog listing, filtering & detail
│   │   ├── orders.ts          # Checkout RPC, user orders, public tracking
│   │   ├── account.ts         # Supabase Auth, profile, addresses, wishlist
│   │   ├── marketing.ts       # Newsletter & contact submissions
│   │   └── admin.ts           # Admin KPIs, CRUD, fulfillment, customers, inbox
│   └── scripts/
│       └── seed.ts            # Reusable catalog seeding script
├── src/
│   ├── components/            # Layout, overlays, product & UI primitives
│   ├── context/StoreContext.tsx
│   ├── data/catalog.ts        # Reference catalog & size guide data
│   ├── lib/api.ts             # Typed API client with Bearer token injection
│   ├── pages/                 # Storefront, Account, Tracking, Auth & AdminDashboardPage
│   └── types/store.ts
└── supabase/
    ├── schema.sql             # Full PostgreSQL schema, triggers, RLS & RPC functions
    └── seed.sql               # Idempotent SQL seed for products, variants & reviews
```

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Supabase project credentials:
```env
PORT=4000
SUPABASE_URL=https://<your-project-ref>.supabase.co
SUPABASE_ANON_KEY=<your-publishable-or-anon-key>
PAYMENT_PROVIDER=demo
```

### 3. Apply Database Schema & Seed (for a new Supabase project)
1. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
2. Run [`supabase/seed.sql`](./supabase/seed.sql) (or `npm run seed` with `SUPABASE_SERVICE_ROLE_KEY`).

### 4. Run Development Server (API + Frontend)
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Express API**: `http://localhost:4000` (proxied automatically via Vite `/api`)

---

## Demo Accounts (Grading)

| Role | Email | Password |
| --- | --- | --- |
| **Administrator** | `admin@sole.studio` | `Admin@123456` |
| **Customer** | `minh.tran@sole.studio` | `Customer@123456` |

> Sample order numbers to test `/track`: **`SL-2026-8492`** (shipped), **`SL-2026-7910`** (delivered), **`SL-2026-8501`** (processing), **`SL-2026-8514`** (confirmed).  
> Promo code to test at checkout: **`WELCOME20`** (\$20 off).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run Express API (`4000`) and Vite dev server (`5173`) concurrently |
| `npm run dev:web` | Run Vite frontend only |
| `npm run dev:server` | Run Express API only with `tsx watch` |
| `npm run build` | Type-check (`tsc -b`) and build production bundle (`vite build`) |
| `npm run lint` | Run `oxlint` static analysis |
| `npm run seed` | Seed product catalog via Supabase API |
| `npm run preview` | Preview built frontend bundle |

---

## Technical Documentation

See [`docs/PROJECT_REPORT.md`](./docs/PROJECT_REPORT.md) for the complete system architecture diagram, 11-table database ERD, use-case matrix, REST API specification, security/RLS audit summary, and deployment checklist.
