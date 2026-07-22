import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '~contexts/AuthContext';
import LoadingScreen from './LoadingScreen';

const ProtectedRoute = ({ children, requireAuth = true }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingScreen fullScreen text="Loading..." bgClassName="bg-[#fef8e7]" />;
  }

  // If authentication is required and user is not authenticated
  if (requireAuth && !isAuthenticated()) {
    const isCheckoutFlow =
      location.pathname === '/complete-order' ||
      location.pathname === '/checkout' ||
      location.pathname === '/checkoutpayment' ||
      location.pathname === '/payment' ||
      location.pathname === '/paymentgallery';
    const loginState = isCheckoutFlow
      ? { from: location.pathname, ...(location.state || {}) }
      : { from: location };

    return <Navigate to="/login" state={loginState} replace />;
  }

  // If authentication is not required and user is authenticated
  if (!requireAuth && isAuthenticated()) {
    // Redirect to home page
    return <Navigate to="/" replace />;
  }

  // Render the protected content
  return children;
};

export default ProtectedRoute;
