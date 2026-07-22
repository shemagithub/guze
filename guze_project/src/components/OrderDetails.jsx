import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaArrowLeft, FaPrint, FaCheck, FaClock, FaBox, FaUser, FaMapMarkerAlt, FaCreditCard } from 'react-icons/fa';
import Invoice from './form/Invoice';
import ProductItemDetailsModal from './ProductItemDetailsModal';
import { formatCurrencySync, formatFrw, formatMoney, getSelectedCurrency, currencies } from "~components/CurrencySelector";
import LoadingScreen from './LoadingScreen';
import OrderProgress from './OrderProgress';
import { API_BASE_URL, IMAGE_BASE, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const OrderDetails = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInvoice, setShowInvoice] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedSubtotal, setConvertedSubtotal] = useState('');
  const [convertedShipping, setConvertedShipping] = useState('');
  const [convertedTotal, setConvertedTotal] = useState('');

  useEffect(() => {
    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  // Currency conversion effect
  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);
      
      if (order) {
        // Convert subtotal
        const subtotalNum = order.subtotal || 0;
        setConvertedSubtotal(formatCurrencySync(subtotalNum, currency));
        
        // Convert shipping
        const shippingNum = order.shipping || 0;
        setConvertedShipping(formatCurrencySync(shippingNum, currency));
        
        // Convert total
        const totalNum = order.total || 0;
        setConvertedTotal(formatCurrencySync(totalNum, currency));
      }
    };

    updateCurrency();

    const handleCurrencyUpdate = () => {
      updateCurrency();
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
    };
  }, [order]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Please log in to view order details');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.order) {
           // Format the order data
           const formattedOrder = {
             id: data.order.id,
             orderNumber: data.order.order_number || `#${data.order.id}`,
             status: data.order.payment_status || 'pending',
             total: parseFloat(data.order.total) || 0,
             subtotal: parseFloat(data.order.subtotal) || 0,
             shipping: parseFloat(data.order.shipping) || 0,
             currency: data.order.currency || 'RWF',
             createdAt: data.order.created_at,
             updatedAt: data.order.updated_at,
             items: data.order.order_items || data.order.items || [],
             customerInfo: {
               firstName: data.order.customer_first_name || '',
               lastName: data.order.customer_last_name || '',
               email: data.order.customer_email || '',
               phone: data.order.customer_phone || ''
             },
             shippingAddress: {
               address: data.order.shipping_address || '',
               city: data.order.shipping_city || '',
               state: data.order.shipping_state || '',
               country: data.order.shipping_country || '',
               postalCode: data.order.shipping_postal_code || ''
             },
             billingAddress: {
               address: data.order.billing_address || '',
               city: data.order.billing_city || '',
               state: data.order.billing_state || '',
               country: data.order.billing_country || '',
               postalCode: data.order.billing_postal_code || ''
             },
             paymentMethod: data.order.payment_method || 'Unknown',
             orderStatus: data.order.status || 'pending'
           };
          setOrder(formattedOrder);
        } else {
          setError('Order not found');
        }
      } else if (response.status === 401) {
        setError('Unauthorized: Please log in again');
      } else {
        setError('Failed to fetch order details');
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
      setError('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <LoadingScreen text="Loading order details..." />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-center py-12">
              <p className="text-red-600 mb-4">{error}</p>
              <button 
                onClick={() => navigate('/profile')}
                className="bg-[#FFA500] text-white px-4 py-2 rounded-lg hover:bg-[#ffc133]"
              >
                Back to Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-center py-12">
              <p className="text-gray-600">Order not found</p>
              <button 
                onClick={() => navigate('/profile')}
                className="bg-[#FFA500] text-white px-4 py-2 rounded-lg hover:bg-[#ffc133] mt-4"
              >
                Back to Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showInvoice) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setShowInvoice(false)}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              <FaArrowLeft className="text-lg" />
              Back to Order Details
            </button>
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-900">Order Invoice</h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium
                ${order.status === 'paid' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-yellow-100 text-yellow-800'}`}
              >
                {order.status.toUpperCase()}
              </span>
            </div>
          </div>

           {/* Invoice Component */}
           <div className="flex justify-center">
             <Invoice 
               orderData={order}
               fromCart={true}
               paymentStatus={order.status}
               orderId={order.id}
             />
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-20 xl:pb-8 sm:pb-12 px-3 sm:px-4 md:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <FaArrowLeft className="text-lg" />
            Back to Profile
          </button>
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">Order Details</h1>
            <span className={`px-3 py-1 rounded-full text-sm font-medium
              ${order.status === 'paid' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-yellow-100 text-yellow-800'}`}
            >
              {order.status.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Order Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Header */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Order #{order.orderNumber}</h2>
                  <p className="text-gray-600">
                    Placed on {new Date(order.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                 <div className="text-right">
                   {selectedCurrency !== 'RWF' ? (
                     <div className="flex flex-col items-end">
                       <span className="text-xs text-gray-500 line-through">{formatMoney(order.total, order.currency)}</span>
                       <p className="text-2xl font-bold text-gray-900">
                         {convertedTotal || formatMoney(order.total, order.currency)}
                       </p>
                     </div>
                   ) : (
                     <p className="text-2xl font-bold text-gray-900">
                       {formatMoney(order.total, order.currency)}
                     </p>
                   )}
                   <p className="text-sm text-gray-500">
                     {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
                   </p>
                   <div className="text-xs text-gray-400 mt-1">
                     {selectedCurrency !== 'RWF' ? (
                       <>
                         <div className="flex flex-col items-end">
                           <span className="line-through">Subtotal: {formatMoney(order.subtotal, order.currency)}</span>
                           <span>Subtotal: {convertedSubtotal || formatMoney(order.subtotal, order.currency)}</span>
                         </div>
                         <div className="flex flex-col items-end">
                           <span className="line-through">Shipping: {formatMoney(order.shipping, order.currency)}</span>
                           <span>Shipping: {convertedShipping || formatMoney(order.shipping, order.currency)}</span>
                         </div>
                       </>
                     ) : (
                       <>
                         <div>Subtotal: {formatMoney(order.subtotal, order.currency)}</div>
                         <div>Shipping: {formatMoney(order.shipping, order.currency)}</div>
                       </>
                     )}
                   </div>
                   {selectedCurrency !== 'RWF' && (
                     <p className="text-[10px] text-gray-400 mt-1">
                       {currencies.find(c => c.code === selectedCurrency)?.name}
                     </p>
                   )}
                 </div>
              </div>

              {/* Order Status */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                {order.status === 'paid' ? (
                  <FaCheck className="text-green-500 text-xl" />
                ) : (
                  <FaClock className="text-yellow-500 text-xl" />
                )}
                <div>
                  <p className="font-semibold text-gray-900">
                    {order.status === 'paid' ? 'Payment Completed' : 'Payment Pending'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {order.status === 'paid' 
                      ? 'Your payment has been processed successfully' 
                      : 'Waiting for payment confirmation'}
                  </p>
                </div>
              </div>
            </div>

            <OrderProgress
              type="store"
              paymentStatus={order.status}
              orderStatus={order.orderStatus}
              className="mb-0"
            />

            {/* Order Items */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <FaBox className="text-gray-600" />
                  Order Items
                </h3>
                <span className="text-xs text-gray-500 italic">
                  Click on any product to view details
                </span>
              </div>
              <div className="space-y-4">
                {(order.items || []).map((item, index) => {
                                    // Get product image - prioritize product_image, fallback to image, then thumbnail
                  let imageFilename = item.product_image || item.image || item.thumbnail || '';
                  // Remove any full URLs and extract just the filename
                  if (imageFilename && imageFilename.includes('/')) {
                    imageFilename = imageFilename.split('/').pop();
                  }
                  const thumb = imageFilename 
                    ? `${IMAGE_BASE}${imageFilename}` 
                    : item.media?.[0] || null;
                  const unitPrice = parseFloat(item.unit_price || item.price || 0);
                  const qty = parseInt(item.quantity, 10) || 0;
                  const lineTotal = parseFloat(item.total_price || (unitPrice * qty));
                  const attributes = item.options || item.attributes || item.meta;

                  return (
                    <div 
                      key={item.id || index} 
                      className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:border-[#FFA500] hover:shadow-md transition-all cursor-pointer"
                      onClick={() => {
                        setSelectedItem(item);
                        setIsItemModalOpen(true);
                      }}
                    >
                      <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
                        {thumb ? (
                          <img 
                            src={thumb} 
                            alt={item.product_name || 'Product'} 
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onError={(e) => {
                              const target = e.target;
                              target.style.display = 'none';
                              // Show placeholder icon if image fails
                              const parent = target.parentElement;
                              if (parent && !parent.querySelector('.fa-box')) {
                                const icon = document.createElement('div');
                                icon.innerHTML = '<svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg>';
                                parent.appendChild(icon);
                              }
                            }}
                          />
                        ) : (
                          <FaBox className="text-gray-400 text-xl" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-gray-900 text-[#FFA500] hover:underline">
                          {item.product_name || item.name || 'Product'}
                        </h4>

                        {(item.product_description || item.description) && (
                          <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                            {item.product_description || item.description}
                          </p>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-sm text-gray-500 mt-2">
                          <div className="flex gap-4 flex-wrap">
                            {item.material && <span>Material: {item.material}</span>}
                            {item.size && <span>Size: {item.size}</span>}
                            <span>Washable: {item.washable !== false ? 'Yes' : 'No'}</span>
                          </div>

                          {/* Show unit price */}
                          <div className="ml-0 sm:ml-auto">
                            {selectedCurrency !== 'RWF' ? (
                              <div className="flex flex-col items-end">
                                <span className="text-[10px] text-gray-500 line-through">Unit: {formatMoney(unitPrice, order.currency)}</span>
                                <span className="text-sm text-gray-700">Unit: <span className="font-medium">{formatCurrencySync(unitPrice, selectedCurrency)}</span></span>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-700">Unit: <span className="font-medium">{formatMoney(unitPrice, order.currency)}</span></span>
                            )}
                          </div>
                        </div>

                        {/* Render attributes/options if available */}
                        {attributes && (
                          <div className="mt-2 text-sm text-gray-600">
                            {Array.isArray(attributes) ? (
                              attributes.map((opt, i) => (
                                <div key={i}>{opt.label || opt.name || opt}</div>
                              ))
                            ) : typeof attributes === 'object' ? (
                              Object.entries(attributes).map(([k, v]) => (
                                <div key={k}>{k}: {String(v)}</div>
                              ))
                            ) : (
                              <div>{String(attributes)}</div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="text-right flex-shrink-0">
                        <p className="font-semibold text-gray-900">Qty: {qty}</p>
                        {selectedCurrency !== 'RWF' ? (
                          <div className="flex flex-col items-end">
                            <span className="text-xs text-gray-500 line-through">{formatMoney(lineTotal, order.currency)}</span>
                            <p className="text-lg font-bold text-gray-900">
                              {formatCurrencySync(lineTotal, selectedCurrency)}
                            </p>
                          </div>
                        ) : (
                          <p className="text-lg font-bold text-gray-900">
                            {formatMoney(lineTotal, order.currency)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sidebar Information */}
          <div className="space-y-6">
            {/* Customer Information */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FaUser className="text-gray-600" />
                Customer Information
              </h3>
              <div className="space-y-2">
                <p className="text-gray-900">
                  <span className="font-medium">Name:</span> {order.customerInfo?.firstName || ''} {order.customerInfo?.lastName || ''}
                </p>
                <p className="text-gray-900">
                  <span className="font-medium">Email:</span> {order.customerInfo?.email || 'Not provided'}
                </p>
                <p className="text-gray-900">
                  <span className="font-medium">Phone:</span> {order.customerInfo?.phone || 'Not provided'}
                </p>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FaMapMarkerAlt className="text-gray-600" />
                Shipping Address
              </h3>
              <div className="space-y-1">
                <p className="text-gray-900">{order.shippingAddress?.address || 'No address provided'}</p>
                {order.shippingAddress?.city && (
                  <p className="text-gray-900">
                    {order.shippingAddress.city}
                    {order.shippingAddress.state && `, ${order.shippingAddress.state}`}
                  </p>
                )}
                <p className="text-gray-900">{order.shippingAddress?.country || 'No country specified'}</p>
                <p className="text-gray-900">{order.shippingAddress?.postalCode || 'No postal code'}</p>
              </div>
            </div>

             {/* Billing Address */}
             <div className="bg-white rounded-lg shadow-sm p-6">
               <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                 <FaMapMarkerAlt className="text-gray-600" />
                 Billing Address
               </h3>
               <div className="space-y-1">
                 <p className="text-gray-900">{order.billingAddress?.address || 'No billing address provided'}</p>
                 {order.billingAddress?.city && (
                   <p className="text-gray-900">
                     {order.billingAddress.city}
                     {order.billingAddress.state && `, ${order.billingAddress.state}`}
                   </p>
                 )}
                 <p className="text-gray-900">{order.billingAddress?.country || 'No country specified'}</p>
                 <p className="text-gray-900">{order.billingAddress?.postalCode || 'No postal code'}</p>
               </div>
             </div>

             {/* Payment Information */}
             <div className="bg-white rounded-lg shadow-sm p-6">
               <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                 <FaCreditCard className="text-gray-600" />
                 Payment Information
               </h3>
               <div className="space-y-2">
                 <p className="text-gray-900">
                   <span className="font-medium">Method:</span> {order.paymentMethod}
                 </p>
                 <p className="text-gray-900">
                   <span className="font-medium">Payment Status:</span> 
                   <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium
                     ${order.status === 'paid' 
                       ? 'bg-green-100 text-green-800' 
                       : 'bg-yellow-100 text-yellow-800'}`}
                   >
                     {order.status.toUpperCase()}
                   </span>
                 </p>
                 <p className="text-gray-900">
                   <span className="font-medium">Order Status:</span> 
                   <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium
                     ${order.orderStatus === 'completed' 
                       ? 'bg-green-100 text-green-800' 
                       : order.orderStatus === 'processing' 
                       ? 'bg-blue-100 text-blue-800'
                       : 'bg-yellow-100 text-yellow-800'}`}
                   >
                     {order.orderStatus.toUpperCase()}
                   </span>
                 </p>
                 <div className="pt-2 border-t border-gray-200">
                   <p className="text-gray-900">
                     <span className="font-medium">Subtotal:</span>
                     {selectedCurrency !== 'RWF' ? (
                       <div className="flex flex-col items-end mt-1">
                         <span className="text-xs text-gray-500 line-through">{formatMoney(order.subtotal, order.currency)}</span>
                         <span>{convertedSubtotal || formatMoney(order.subtotal, order.currency)}</span>
                       </div>
                     ) : (
                       <span className="ml-2">{formatMoney(order.subtotal, order.currency)}</span>
                     )}
                   </p>
                   <p className="text-gray-900">
                     <span className="font-medium">Shipping:</span>
                     {selectedCurrency !== 'RWF' ? (
                       <div className="flex flex-col items-end mt-1">
                         <span className="text-xs text-gray-500 line-through">{formatMoney(order.shipping, order.currency)}</span>
                         <span>{convertedShipping || formatMoney(order.shipping, order.currency)}</span>
                       </div>
                     ) : (
                       <span className="ml-2">{formatMoney(order.shipping, order.currency)}</span>
                     )}
                   </p>
                   <p className="text-gray-900 font-semibold">
                     <span className="font-medium">Total:</span>
                     {selectedCurrency !== 'RWF' ? (
                       <div className="flex flex-col items-end mt-1">
                         <span className="text-xs text-gray-500 line-through">{formatMoney(order.total, order.currency)}</span>
                         <span>{convertedTotal || formatMoney(order.total, order.currency)}</span>
                       </div>
                     ) : (
                       <span className="ml-2">{formatMoney(order.total, order.currency)}</span>
                     )}
                   </p>
                   {selectedCurrency !== 'RWF' && (
                     <p className="text-xs text-gray-500 text-center mt-2">
                       {currencies.find(c => c.code === selectedCurrency)?.name}
                     </p>
                   )}
                 </div>
               </div>
             </div>

            {/* Actions */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => setShowInvoice(true)}
                  className="w-full bg-[#FFA500] text-white py-2 px-4 rounded-lg hover:bg-[#ffc133] 
                    transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  <FaPrint />
                  View Invoice
                </button>
                <button
                  onClick={() => navigate('/profile')}
                  className="w-full bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 
                    transition-colors duration-200"
                >
                  Back to Profile
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Product Item Details Modal */}
        <ProductItemDetailsModal
          item={selectedItem}
          currency={order?.currency || 'RWF'}
          isOpen={isItemModalOpen}
          onClose={() => {
            setIsItemModalOpen(false);
            setSelectedItem(null);
          }}
        />
      </div>
    </div>
  );
};

export default OrderDetails;
