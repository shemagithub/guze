import { useState, useEffect } from 'react';
import { Routes, Route } from "react-router-dom";
import Footer from "~containers/Footer";
import Navbar from "~containers/Navbar";
import Sidebar from "~containers/Sidebar";
import Home from "~pages/Home";
import Service from "~pages/Service";
import NoPage from "~pages/NoPage";
import Gallery from "~pages/Gallery";
import Store from "~pages/Store";
import Login from "~pages/Login";
import Verification from "~pages/Verification";
import Contact from "~pages/Contact";
import Book from "~pages/Book";
import Payment from './pages/Payment';
import PaymentGallery from './pages/PaymentGallery';
import Checkout from './pages/Checkout';
import Buy from './pages/Buy';
import Print from './pages/Print';
import Profile from './pages/Profile';
import OrderDetails from './components/OrderDetails';
import Soon from './pages/Soon';
import Wishlist from './pages/Whishlist';
import Cart from './pages/Cart';
import HelpCenter from './pages/HelpCenter';
import TermsOfService from './pages/TermsOfService';
import Legal from './pages/Legal';
import FAQ from './pages/FAQ';
import AboutUs from './pages/AboutUs';
import Privacy from './pages/Privacy';
import Transactions from './pages/Transactions';
import Returns from './pages/Returns';
import GuzeQuill from './pages/GuzeQuill';
import GuzeQuillGallery from './pages/GuzeQuillGallery';
import GuzeQuillCreate from './pages/GuzeQuillCreate';
import CustomOrder from './pages/CustomOrder';
import { AuthProvider } from './contexts/AuthContext';
import { LoadingProvider } from './contexts/LoadingContext';
import GlobalLoadingOverlay from './components/GlobalLoadingOverlay';
import ProtectedRoute from './components/ProtectedRoute';
import useScrollToTop from './hooks/useScrollToTop';
import Chatbot from './components/Chatbot';
import useGlobalRouteLoading from './hooks/useGlobalRouteLoading';
import { Toaster } from 'react-hot-toast';


// Add this new component for the bouncing icon


const App = () => {
  const [showBounce, setShowBounce] = useState(false);
  
  // Use scroll to top hook for automatic scrolling on route changes
  useScrollToTop();
  // Brief global overlay on route changes
  useGlobalRouteLoading();

  useEffect(() => {
    const hasVisited = localStorage.getItem('hasVisited');
    if (!hasVisited) {
      setShowBounce(true);
      localStorage.setItem('hasVisited', 'true');
      
      // Remove the animation after 4 seconds
      const timer = setTimeout(() => {
        setShowBounce(false);
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <AuthProvider>
      <div className="bg-[#FEF7DD] overflow-hidden">
        <Toaster position="bottom-center" toastOptions={{ duration: 4000 }} />
        <GlobalLoadingOverlay />
        <Routes>
          <Route path="/login" element={
            <ProtectedRoute requireAuth={false}>
              <Login />
            </ProtectedRoute>
          } />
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
                <Routes>
                  <Route index path="/" element={<Home />} />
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
                  <Route path="/checkout" element={
                    <ProtectedRoute>
                      <Checkout />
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
      </div>
    </AuthProvider>
  );
};

export default App;
