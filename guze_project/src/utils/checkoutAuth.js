import { toast } from 'react-hot-toast';

/** Login redirect state that preserves checkout payload after sign-in. */
export function buildCheckoutLoginState(checkoutState = {}, fromPath = '/complete-order') {
  return {
    from: fromPath,
    ...checkoutState,
  };
}

/** Shipping details page — first step before payment review. */
export function navigateToCompleteOrder(navigate, isAuthenticated, checkoutState = {}) {
  if (!isAuthenticated?.()) {
    toast.error('Please log in to proceed to checkout', {
      position: 'bottom-center',
      autoClose: 3000,
    });
    navigate('/login', { state: buildCheckoutLoginState(checkoutState, '/complete-order') });
    return false;
  }

  navigate('/complete-order', { state: checkoutState });
  return true;
}

/** Payment review page — requires delivery details unless formData is already provided. */
export function navigateToCheckout(navigate, isAuthenticated, checkoutState = {}) {
  if (!isAuthenticated?.()) {
    toast.error('Please log in to proceed to checkout', {
      position: 'bottom-center',
      autoClose: 3000,
    });
    const fromPath = checkoutState.formData ? '/checkout' : '/complete-order';
    navigate('/login', { state: buildCheckoutLoginState(checkoutState, fromPath) });
    return false;
  }

  const path = checkoutState.formData ? '/checkout' : '/complete-order';
  navigate(path, { state: checkoutState });
  return true;
}
