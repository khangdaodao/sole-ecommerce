import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Header } from './components/layout/Header.tsx';
import { CartDrawer } from './components/overlays/CartDrawer.tsx';
import { QuickViewModal } from './components/overlays/QuickViewModal.tsx';
import { SearchOverlay } from './components/overlays/SearchOverlay.tsx';
import { SizeGuideModal } from './components/overlays/SizeGuideModal.tsx';
import { ToastContainer } from './components/ui/ToastContainer.tsx';
import { HomePage } from './pages/HomePage.tsx';

const ProductListingPage = lazy(() =>
  import('./pages/ProductListingPage.tsx').then((m) => ({ default: m.ProductListingPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage.tsx').then((m) => ({ default: m.ProductDetailPage }))
);
const CartPage = lazy(() => import('./pages/CartPage.tsx').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage.tsx').then((m) => ({ default: m.CheckoutPage })));
const AuthPage = lazy(() => import('./pages/AuthPage.tsx').then((m) => ({ default: m.AuthPage })));
const AccountPage = lazy(() => import('./pages/AccountPage.tsx').then((m) => ({ default: m.AccountPage })));
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage.tsx').then((m) => ({ default: m.AdminDashboardPage }))
);
const OrderTrackingPage = lazy(() =>
  import('./pages/OrderTrackingPage.tsx').then((m) => ({ default: m.OrderTrackingPage }))
);
const AboutPage = lazy(() => import('./pages/AdditionalPages.tsx').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/AdditionalPages.tsx').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('./pages/AdditionalPages.tsx').then((m) => ({ default: m.FaqPage })));
const SizeGuidePage = lazy(() => import('./pages/AdditionalPages.tsx').then((m) => ({ default: m.SizeGuidePage })));
const PolicyPage = lazy(() => import('./pages/AdditionalPages.tsx').then((m) => ({ default: m.PolicyPage })));
const NotFoundPage = lazy(() => import('./pages/AdditionalPages.tsx').then((m) => ({ default: m.NotFoundPage })));

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, search]);
  return null;
}

function PageFallback() {
  return (
    <div className="mx-auto max-w-[1320px] px-5 py-16 md:px-10">
      <div className="h-8 w-48 rounded skeleton-shimmer" />
      <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[4/5] rounded-[8px] skeleton-shimmer" />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col bg-[#FAFAF8] text-[#191919]">
          <Header />
          <main className="flex-1">
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ProductListingPage />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/track" element={<OrderTrackingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/size-guide" element={<SizeGuidePage />} />
                <Route path="/shipping-policy" element={<PolicyPage kind="shipping" />} />
                <Route path="/return-policy" element={<PolicyPage kind="return" />} />
                <Route path="/privacy-policy" element={<PolicyPage kind="privacy" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>

        <CartDrawer />
        <SearchOverlay />
        <QuickViewModal />
        <SizeGuideModal />
        <ToastContainer />
      </StoreProvider>
    </BrowserRouter>
  );
}
