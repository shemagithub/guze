import { useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route } from "react-router-dom";
import Footer from "~containers/Footer";
import Navbar from "~containers/Navbar";
import Sidebar from "~containers/Sidebar";
import LoadingScreen from './components/LoadingScreen';
import { AuthProvider } from './contexts/AuthContext';
import { LoadingProvider } from './contexts/LoadingContext';
import GlobalLoadingOverlay from './components/GlobalLoadingOverlay';
import ProtectedRoute from './components/ProtectedRoute';
import useScrollToTop from './hooks/useScrollToTop';
import useGoogleAnalytics from './hooks/useGoogleAnalytics';
import Chatbot from './components/Chatbot';
import CustomOrderQuoteReminder from './components/CustomOrderQuoteReminder';
import CustomOrderPaymentBanner from './components/CustomOrderPaymentBanner';
import useRegionalPricing from './hooks/useRegionalPricing';
import useGlobalRouteLoading from './hooks/useGlobalRouteLoading';
import { Toaster } from 'react-hot-toast';

const Home = lazy(() => import('~pages/Home'));
const Service = lazy(() => import('~pages/Service'));
const NoPage = lazy(() => import('~pages/NoPage'));
const Gallery = lazy(() => import('~pages/Gallery'));
const Store = lazy(() => import('~pages/Store'));
const Login = lazy(() => import('~pages/Login'));
const Verification = lazy(() => import('~pages/Verification'));
const Contact = lazy(() => import('~pages/Contact'));
const Book = lazy(() => import('~pages/Book'));
const Payment = lazy(() => import('./pages/Payment'));
const PaymentGallery = lazy(() => import('./pages/PaymentGallery'));
const Checkout = lazy(() => import('./pages/Checkout'));
const CompleteOrder = lazy(() => import('./pages/CompleteOrder'));
const ChoosePaymentMethod = lazy(() => import('./pages/ChoosePaymentMethod'));
const PaymentReturn = lazy(() => import('./pages/PaymentReturn'));
const Buy = lazy(() => import('./pages/Buy'));
const Print = lazy(() => import('./pages/Print'));
const Profile = lazy(() => import('./pages/Profile'));
const OrderDetails = lazy(() => import('./components/OrderDetails'));
const Soon = lazy(() => import('./pages/Soon'));
const Wishlist = lazy(() => import('./pages/Whishlist'));
const Cart = lazy(() => import('./pages/Cart'));
const HelpCenter = lazy(() => import('./pages/HelpCenter'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const Legal = lazy(() => import('./pages/Legal'));
const FAQ = lazy(() => import('./pages/FAQ'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Returns = lazy(() => import('./pages/Returns'));
const GuzeQuill = lazy(() => import('./pages/GuzeQuill'));
const GuzeQuillGallery = lazy(() => import('./pages/GuzeQuillGallery'));
const GuzeQuillCreate = lazy(() => import('./pages/GuzeQuillCreate'));
const CustomOrder = lazy(() => import('./pages/CustomOrder'));
const CustomOrderPayment = lazy(() => import('./pages/CustomOrderPayment'));
const ReviewInvite = lazy(() => import('./pages/ReviewInvite'));

const PageLoader = () => (
  <LoadingScreen fullScreen text="Loading page..." bgClassName="bg-[#FEF7DD]" />
);

const App = () => {
  const [showBounce, setShowBounce] = useState(false);
  
  useScrollToTop();
  useGoogleAnalytics();
  useGlobalRouteLoading();
  useRegionalPricing();

  useEffect(() => {
    const hasVisited = localStorage.getItem('hasVisited');
    if (!hasVisited) {
      setShowBounce(true);
      localStorage.setItem('hasVisited', 'true');
      
      const timer = setTimeout(() => {
        setShowBounce(false);
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <AuthProvider>
      <LoadingProvider>
      <div className="bg-[#FEF7DD] overflow-hidden">
        <Toaster position="bottom-center" toastOptions={{ duration: 4000 }} />
        <CustomOrderQuoteReminder />
        <GlobalLoadingOverlay />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={
              <ProtectedRoute requireAuth={false}>
                <Login />
              </ProtectedRoute>
            } />
            <Route path="/review/:token" element={<ReviewInvite />} />
            <Route path="/verification" element={
              <ProtectedRoute requireAuth={false}>
                <Verification />
              </ProtectedRoute>
            } />
            <Route
              path="/*"
              element={
                <>
                  <Navbar />
                  <CustomOrderPaymentBanner />
                  <Routes>
                    <Route index element={<Home />} />
                    <Route path="*" element={<NoPage />} />
                    <Route path="artgallery" element={<Gallery />} />
                    <Route path="services" element={<Service />} />
                    <Route path="store" element={<Store />} />
                    <Route path="contact" element={<Contact />} />
                    <Route path="book" element={<Book />} />
                    <Route path="/payment" element={<Payment />} />
                    <Route path="/paymentgallery" element={
                      <ProtectedRoute>
                        <PaymentGallery />
                      </ProtectedRoute>
                    } />
                    <Route path="/complete-order" element={
                      <ProtectedRoute>
                        <CompleteOrder />
                      </ProtectedRoute>
                    } />
                    <Route path="/checkout" element={
                      <ProtectedRoute>
                        <Checkout />
                      </ProtectedRoute>
                    } />
                    <Route path="/choose-payment-method" element={
                      <ProtectedRoute>
                        <ChoosePaymentMethod />
                      </ProtectedRoute>
                    } />
                    <Route path="/payment-return" element={
                      <ProtectedRoute>
                        <PaymentReturn />
                      </ProtectedRoute>
                    } />
                    <Route path="/buy" element={<Buy />} />
                    <Route path="/print" element={<Print />} />
                    <Route path="/profile" element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    } />
                    <Route path="/orders/:orderId" element={
                      <ProtectedRoute>
                        <OrderDetails />
                      </ProtectedRoute>
                    } />
                    <Route path="/soon" element={<Soon />} />
                    <Route path="/wishlist" element={
                      <ProtectedRoute>
                        <Wishlist />
                      </ProtectedRoute>
                    } />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/help" element={<HelpCenter />} />
                    <Route path="/terms" element={<TermsOfService />} />
                    <Route path="/legal" element={<Legal />} />
                    <Route path="/faq" element={<FAQ />} />
                    <Route path="/aboutus" element={<AboutUs />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/transactions" element={<Transactions />} />
                    <Route path="/returns" element={<Returns />} />
                    <Route path="/guzequill" element={<GuzeQuill />} />
                    <Route path="/guzequill-gallery" element={<GuzeQuillGallery />} />
                    <Route path="/guzequill-create" element={<GuzeQuillCreate />} />
                    <Route path="/custom-order" element={<CustomOrder />} />
                    <Route path="/custom-order/pay/:id" element={
                      <ProtectedRoute>
                        <CustomOrderPayment />
                      </ProtectedRoute>
                    } />
                  </Routes>
                  <Sidebar />
                  <Footer />
                  <div style={{ position: 'relative', zIndex: 10000 }}>
                    <Chatbot />
                  </div>
                </>
              }
            />
          </Routes>
        </Suspense>
      </div>
      </LoadingProvider>
    </AuthProvider>
  );
};

export default App;
