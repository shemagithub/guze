import { toast } from 'react-hot-toast';

/** Login redirect state that preserves checkout payload after sign-in. */
export function buildCheckoutLoginState(checkoutState = {}) {
  return {
    from: '/checkout',
    ...checkoutState,
  };
}

/** Send guest users to login; authenticated users go straight to checkout. */
export function navigateToCheckout(navigate, isAuthenticated, checkoutState = {}) {
  if (!isAuthenticated?.()) {
    toast.error('Please log in to proceed to checkout', {
      position: 'bottom-center',
      autoClose: 3000,
    });
    navigate('/login', { state: buildCheckoutLoginState(checkoutState) });
    return false;
  }

  navigate('/checkout', { state: checkoutState });
  return true;
}
