/** Navigation target after login — preserves checkout cart/product state. */
export function getPostLoginNavigation(state) {
  const fromPath =
    typeof state?.from === 'string' ? state.from : state?.from?.pathname;

  if (fromPath === '/checkout') {
    const nested = state?.from?.state || {};
    const cartData = state?.cartData ?? nested.cartData;
    const product = state?.product ?? state?.productDetails ?? nested.product ?? nested.productDetails;

    return {
      pathname: '/checkout',
      state: {
        cartData,
        fromCart: state?.fromCart ?? nested.fromCart ?? !product,
        source: state?.source ?? nested.source,
        product,
        productDetails: state?.productDetails ?? nested.productDetails ?? product,
        formData: state?.formData ?? nested.formData,
        fromGallery: state?.fromGallery ?? nested.fromGallery,
        isPrintOrder: state?.isPrintOrder ?? nested.isPrintOrder,
        fromPayment: state?.fromPayment ?? nested.fromPayment,
      },
    };
  }

  const intent = state?.intent;
  const artworkId = state?.artworkId;

  if (intent === 'print' && artworkId) {
    return { pathname: `/print?id=${artworkId}` };
  }
  if (intent === 'purchase' && artworkId) {
    return { pathname: `/buy?id=${artworkId}` };
  }

  const rawFrom = state?.from;
  let path = '/';
  if (typeof rawFrom === 'string') path = rawFrom;
  else if (rawFrom?.pathname) path = rawFrom.pathname;

  if (path === '/gallery') path = '/artgallery';
  return { pathname: path };
}
