import { API_BASE_URL } from '../../config/api';
import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { listAddresses } from '../../api/userService';
import guzeLogo from '../../assets/img/img-guze-menu-logo.png';
import { FaPrint } from 'react-icons/fa';
import { formatCurrencySync, getSelectedCurrency, currencies } from "../../components/CurrencySelector";

const Invoice = ({ cartData, fromCart, paymentStatus = 'pending', orderId: propOrderId, orderData }) => {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [totalAmount, setTotalAmount] = useState('0 RWF');
  const [subtotal, setSubtotal] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [currency, setCurrency] = useState('RWF');
  const [cartItems, setCartItems] = useState([]);
  const [userAddress, setUserAddress] = useState(null);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);
  const [currentPaymentStatus, setCurrentPaymentStatus] = useState(paymentStatus);
  const [orderId, setOrderId] = useState(null);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedSubtotal, setConvertedSubtotal] = useState('');
  const [convertedShipping, setConvertedShipping] = useState('');
  const [convertedTotal, setConvertedTotal] = useState('');
  const invoiceRef = useRef(null);

  // Fetch user's address
  const fetchUserAddress = async () => {
    if (!isAuthenticated()) return;
    
    try {
      setIsLoadingAddress(true);
      const response = await listAddresses();
      const addresses = response.addresses || [];
      
      // Use the first address if available
      if (addresses.length > 0) {
        setUserAddress(addresses[0]);
      }
    } catch (error) {
      console.error('Error fetching user address:', error);
    } finally {
      setIsLoadingAddress(false);
    }
  };

  // Fetch current payment status from database
  const fetchPaymentStatus = async (orderId) => {
    if (!orderId) return;
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No authentication token found');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const orderData = await response.json();
        if (orderData.success && orderData.order) {
          setCurrentPaymentStatus(orderData.order.payment_status || 'pending');
        }
      } else if (response.status === 401) {
        console.error('Unauthorized: Please log in again');
      } else {
        console.error('Failed to fetch payment status:', response.status);
      }
    } catch (error) {
      console.error('Error fetching payment status:', error);
    }
  };

  useEffect(() => {
    // Handle orderData prop (from OrderDetails component)
    if (orderData) {
      setOrderId(orderData.id);
      setCurrentPaymentStatus(orderData.status);
      setTotalAmount(`${(orderData.total || 0).toLocaleString()} ${orderData.currency || 'RWF'}`);
      setSubtotal(orderData.subtotal || 0);
      setShipping(orderData.shipping || 0);
      setCurrency(orderData.currency || 'RWF');
      setCartItems(orderData.items || []);
      setFormData({
        firstName: orderData.customerInfo?.firstName || '',
        lastName: orderData.customerInfo?.lastName || '',
        email: orderData.customerInfo?.email || '',
        phone: orderData.customerInfo?.phone || '',
        address: orderData.shippingAddress?.address || '',
        city: orderData.shippingAddress?.city || '',
        state: orderData.shippingAddress?.state || '',
        country: { name: orderData.shippingAddress?.country || '' },
        postalCode: orderData.shippingAddress?.postalCode || ''
      });
      setPaymentMethod(orderData.paymentMethod || 'card');
      return;
    }

    // Get form data from location state
    if (location.state?.formData) {
      setFormData(location.state.formData);
    }
    
    // Get payment method from location state if available
    if (location.state?.paymentMethod) {
      setPaymentMethod(location.state.paymentMethod);
    }
    
    // Get total amount from location state if available
    if (location.state?.totalAmount) {
      setTotalAmount(location.state.totalAmount);
    }

    // Get order ID from props or location state
    if (propOrderId) {
      setOrderId(propOrderId);
    } else if (location.state?.orderId) {
      setOrderId(location.state.orderId);
    }

    // Get payment status from location state if available
    if (location.state?.paymentStatus) {
      setCurrentPaymentStatus(location.state.paymentStatus);
    }

    // Handle cart data from props or location state
    if (cartData && fromCart) {
      setCartItems(cartData.items || []);
      setTotalAmount(`${cartData.total.toLocaleString()} RWF`);
    } else if (location.state?.cartData) {
      setCartItems(location.state.cartData.items || []);
      setTotalAmount(`${location.state.cartData.total.toLocaleString()} RWF`);
    } else if (cartData) {
      // Handle single product checkout
      setCartItems(cartData.items || []);
      setTotalAmount(`${cartData.total.toLocaleString()} RWF`);
    }

    // Fetch user address if authenticated
    if (isAuthenticated()) {
      fetchUserAddress();
    }
  }, [location, cartData, fromCart, isAuthenticated, orderData]);

  // Fetch payment status when order ID is available
  useEffect(() => {
    if (orderId) {
      fetchPaymentStatus(orderId);
      // Set up interval to check payment status every 30 seconds
      const interval = setInterval(() => {
        fetchPaymentStatus(orderId);
      }, 30000);
      
      return () => clearInterval(interval);
    }
  }, [orderId]);

  // Calculate total from cart items if total is not provided
  useEffect(() => {
    if (cartItems.length > 0 && totalAmount === '0 RWF') {
      const calculatedTotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      setTotalAmount(`${calculatedTotal.toLocaleString()} RWF`);
    }
  }, [cartItems, totalAmount]);

  // Currency conversion effect
  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);
      
      // Convert subtotal
      const subtotalNum = subtotal || cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      setConvertedSubtotal(formatCurrencySync(subtotalNum, currency));
      
      // Convert shipping
      const shippingNum = shipping || 0;
      setConvertedShipping(formatCurrencySync(shippingNum, currency));
      
      // Convert total
      const totalNum = parseFloat(String(totalAmount).replace(/[^0-9.]/g, '')) || 
                      cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      setConvertedTotal(formatCurrencySync(totalNum, currency));
    };

    updateCurrency();

    const handleCurrencyUpdate = () => {
      updateCurrency();
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
    };
  }, [cartItems, subtotal, shipping, totalAmount]);

  const handlePrint = () => {
    // Get the invoice element
    const invoiceElement = invoiceRef.current;
    if (!invoiceElement) return;

    // Clone the element to avoid modifying the original
    const clonedElement = invoiceElement.cloneNode(true);
    
    // Remove action buttons from the cloned element
    const actionButtons = clonedElement.querySelector('.absolute.top-4.right-4.flex.space-x-2');
    if (actionButtons) {
      actionButtons.remove();
    }

    // Calculate converted values for print
    const currentCurrency = getSelectedCurrency();
    const subtotalNum = subtotal || cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalNum = parseFloat(String(totalAmount).replace(/[^0-9.]/g, '')) || 
                    cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Helper function to format item price for print
    const formatItemPrice = (price) => {
      if (currentCurrency !== 'RWF') {
        return `${formatCurrencySync(parseFloat(price) || 0, currentCurrency)} (${price} RWF)`;
      }
      return `${price} RWF`;
    };

    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    
    // Create the print content with exact styling
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Guze Invoice</title>
          <style>
            @font-face {
              font-family: 'Typodermic';
              src: url('https://fonts.cdnfonts.com/css/typodermic') format('woff2');
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: 'Typodermic', sans-serif;
              margin: 0;
              padding: 0;
              background-color: white;
              width: 100%;
              height: 100vh;
              display: flex;
              justify-content: center;
              align-items: flex-start;
            }
            .invoice-wrapper {
              width: 420px;
              min-height: 760px;
              padding: 0;
              background-color: white;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              border-radius: 12px;
              position: relative;
              overflow: hidden;
            }
            .invoice-content {
              padding: 24px;
              font-family: 'Typodermic', sans-serif;
            }
            .payment-status-stamp {
              position: absolute;
              top: 16px;
              right: 16px;
              width: 160px;
              height: 80px;
              border-radius: 10px;
              transform: rotate(12deg);
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 
                0 6px 12px rgba(0, 0, 0, 0.4),
                inset 0 2px 0 rgba(255, 255, 255, 0.3),
                inset 0 -2px 0 rgba(0, 0, 0, 0.3);
              filter: drop-shadow(3px 3px 6px rgba(0, 0, 0, 0.4));
              z-index: 10;
            }
            .payment-status-stamp.paid {
              background: linear-gradient(135deg, #16a34a, #15803d);
              border: 4px solid #166534;
            }
            .payment-status-stamp.unpaid {
              background: linear-gradient(135deg, #dc2626, #b91c1c);
              border: 4px solid #991b1b;
            }
            .payment-status-stamp::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              bottom: 0;
              background: 
                radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.1) 1px, transparent 1px),
                radial-gradient(circle at 80% 80%, rgba(0, 0, 0, 0.1) 1px, transparent 1px),
                radial-gradient(circle at 40% 60%, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
              background-size: 8px 8px, 12px 12px, 6px 6px;
              border-radius: 6px;
            }
            .payment-status-text {
              color: white;
              font-weight: 900;
              font-size: 18px;
              font-family: 'Typodermic', sans-serif;
              letter-spacing: 0.2em;
              text-shadow: 
                2px 2px 0 rgba(0, 0, 0, 0.6),
                -1px -1px 0 rgba(0, 0, 0, 0.4);
              position: relative;
              z-index: 1;
            }
            .logo-section {
              display: flex;
              align-items: center;
              justify-content: space-between;
              margin-bottom: 24px;
            }
            .logo {
              height: 56px;
            }
            .section {
              margin-bottom: 24px;
            }
            .section-title {
              font-weight: bold;
              font-size: 16px;
              color: #000000;
              margin-bottom: 4px;
            }
            .section-content {
              color: #000000;
              font-size: 14px;
              line-height: 1.4;
            }
            .items-section {
              margin-bottom: 24px;
            }
            .item-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 8px;
              padding: 4px 0;
            }
            .item-details {
              flex: 1;
            }
            .item-name {
              font-weight: 500;
              font-size: 14px;
              color: #000000;
              margin-bottom: 2px;
            }
            .item-description {
              font-size: 12px;
              color: #000000;
              margin-bottom: 4px;
            }
            .item-properties {
              display: flex;
              gap: 16px;
              font-size: 12px;
              color: #000000;
            }
            .item-quantity {
              text-align: right;
              margin-left: 16px;
            }
            .item-qty {
              font-weight: 600;
              font-size: 14px;
              color: #000000;
            }
            .item-price {
              font-weight: 600;
              font-size: 14px;
              color: #000000;
            }
            .address-section {
              margin-bottom: 24px;
            }
            .address-content {
              font-size: 14px;
              color: #000000;
              line-height: 1.4;
            }
            .order-summary {
              margin-bottom: 16px;
            }
            .summary-row {
              display: flex;
              justify-content: space-between;
              font-size: 12px;
              margin-bottom: 4px;
            }
            .summary-label {
              color: #000000;
            }
            .summary-value {
              color: #000000;
            }
            .total-section {
              background-color: #FEF7DD;
              height: 48px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 8px;
              padding: 0 8px;
            }
            .total-text {
              font-weight: 800;
              font-size: 20px;
              color: black;
            }
            .thank-you {
              text-align: center;
              font-weight: bold;
              font-size: 16px;
              color: #000000;
              margin-top: 16px;
            }
            .contact {
              text-align: center;
              font-size: 12px;
              color: #000000;
              margin-top: 4px;
            }
            @media print {
              body {
                padding: 0;
                margin: 0;
              }
              .invoice-wrapper {
                box-shadow: none;
                width: 100%;
                max-width: 420px;
              }
            }
          </style>
        </head>
        <body>
          <div class="invoice-wrapper">
            <!-- Payment Status Stamp -->
            <div class="payment-status-stamp ${paymentStatus === 'paid' ? 'paid' : 'unpaid'}">
              <span class="payment-status-text">${paymentStatus === 'paid' ? 'PAID' : 'UNPAID'}</span>
            </div>
            
            <div class="invoice-content">
              <div class="logo-section">
                <img src="${guzeLogo}" alt="Guze" class="logo" />
              </div>
              
              <div class="section">
                <div class="section-title">Receipt to</div>
                <div class="section-content">
                  ${userAddress ? 
                    `${userAddress.first_name || ''} ${userAddress.last_name || ''}` : 
                    (formData?.firstName || user?.name || 'Guest')} ${formData?.lastName || ''}<br>
                  ${userAddress?.email || formData?.email || user?.email || 'No email provided'}<br>
                  ${userAddress?.phone || formData?.phone || user?.phone || 'No phone provided'}
                </div>
              </div>
              
              <div class="items-section">
                <div class="section-title">Items</div>
                ${cartItems.length > 0 ? cartItems.map(item => `
                  <div class="item-row">
                    <div class="item-details">
                      <div class="item-name">${item.name}</div>
                      ${item.description ? `<div class="item-description">${item.description}</div>` : ''}
                      <div class="item-properties">
                        ${item.material ? `<span>Material: ${item.material}</span>` : ''}
                        ${item.size ? `<span>Size: ${item.size}</span>` : ''}
                        <span>Washable: ${item.washable || 'Yes'}</span>
                      </div>
                    </div>
                    <div class="item-quantity">
                      <div class="item-qty">Qty: ${item.quantity}</div>
                      <div class="item-price">${formatItemPrice(item.price)}</div>
                    </div>
                  </div>
                `).join('') : '<div class="section-content">No items in cart</div>'}
              </div>
              
              <div class="address-section">
                <div class="section-title">Address</div>
                <div class="address-content">
                  ${userAddress ? 
                    `${userAddress.street_address || 'No address provided'}<br>
                    ${userAddress.street_address2 ? userAddress.street_address2 + '<br>' : ''}
                    ${userAddress.city || ''}${userAddress.city && userAddress.province ? ', ' : ''}${userAddress.province || ''}<br>
                    ${userAddress.country || 'No country specified'}<br>
                    ${userAddress.zip_code || 'No postal code provided'}` :
                    `${formData?.address || 'No address provided'}<br>
                    ${formData?.city || ''}${formData?.city && formData?.state ? ', ' : ''}${formData?.state || ''}<br>
                    ${formData?.country?.name || 'No country specified'}<br>
                    ${formData?.postalCode || 'No postal code provided'}`}
                </div>
              </div>
              
              ${cartItems.length > 0 ? `
                <div class="order-summary">
                  <div class="section-title">Order Summary</div>
                  <div class="summary-row">
                    <span class="summary-label">Subtotal (${cartItems.length} items)</span>
                    <span class="summary-value">${currentCurrency !== 'RWF' ? `${formatCurrencySync(subtotalNum, currentCurrency)} (${subtotalNum.toLocaleString()} ${currency})` : `${subtotalNum.toLocaleString()} ${currency}`}</span>
                  </div>
                  <div class="summary-row">
                    <span class="summary-label">Shipping</span>
                    <span class="summary-value">${currentCurrency !== 'RWF' ? (shipping > 0 ? `${formatCurrencySync(shipping, currentCurrency)} (${shipping.toLocaleString()} ${currency})` : 'Free') : (shipping > 0 ? `${shipping.toLocaleString()} ${currency}` : 'Free')}</span>
                  </div>
                </div>
              ` : ''}
              
              <div class="total-section">
                <span class="total-text">TOTAL</span>
                <span class="total-text">${currentCurrency !== 'RWF' ? `${formatCurrencySync(totalNum, currentCurrency)} (${totalAmount || (cartItems.length > 0 ? cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString() + ' ' + currency : '0 ' + currency)})` : (totalAmount || (cartItems.length > 0 ? cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString() + ' ' + currency : '0 ' + currency))}</span>
              </div>
              
              <div class="payment-status-indicator" style="margin-top: 12px; padding: 12px; text-align: center; font-weight: bold; font-size: 12px; border-radius: 8px; ${currentPaymentStatus === 'paid' ? 'background-color: #dcfce7; color: #166534; border: 1px solid #bbf7d0;' : 'background-color: #fef2f2; color: #991b1b; border: 1px solid #fecaca;'}">
                <span style="display: flex; align-items: center; justify-content: center; gap: 8px;">
                  <div style="width: 8px; height: 8px; border-radius: 50%; ${currentPaymentStatus === 'paid' ? 'background-color: #16a34a;' : 'background-color: #dc2626;'}"></div>
                  Payment Status: ${currentPaymentStatus === 'paid' ? 'PAID' : 'PENDING'}
                </span>
              </div>
              
              <div class="thank-you">
                THANK YOU FOR SHOPPING WITH US!
              </div>
              
              <div class="contact">
                For any questions, please contact support@guze.com
              </div>
            </div>
          </div>
        </body>
      </html>
    `;
    
    // Write the content to the new window
    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // Wait for resources to load before printing
    printWindow.onload = function() {
      printWindow.focus();
      printWindow.print();
    };
  };


  return (
    <div className="bg-white rounded-xl mt-4 h-auto min-h-[760px] w-full sm:h-auto sm:w-[420px] font-['Typodermic'] p-6 shadow-xl relative overflow-hidden border border-gray-200" id="invoice-to-print" ref={invoiceRef}>
      {/* Payment Status Stamp */}
      <div className={`absolute top-4 right-4 w-40 h-20 rounded-lg transform rotate-12 flex items-center justify-center shadow-lg ${
        currentPaymentStatus === 'paid' 
          ? 'bg-gradient-to-br from-green-600 to-green-700 border-4 border-green-800' 
          : 'bg-gradient-to-br from-red-600 to-red-700 border-4 border-red-800'
      }`}
           style={{
             boxShadow: '0 6px 12px rgba(0, 0, 0, 0.4), inset 0 2px 0 rgba(255, 255, 255, 0.3), inset 0 -2px 0 rgba(0, 0, 0, 0.3)',
             filter: 'drop-shadow(3px 3px 6px rgba(0, 0, 0, 0.4))'
           }}>
        <div className="absolute inset-0 rounded-md" 
             style={{
               background: `
                 radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.1) 1px, transparent 1px),
                 radial-gradient(circle at 80% 80%, rgba(0, 0, 0, 0.1) 1px, transparent 1px),
                 radial-gradient(circle at 40% 60%, rgba(255, 255, 255, 0.05) 1px, transparent 1px)
               `,
               backgroundSize: '8px 8px, 12px 12px, 6px 6px'
             }}>
        </div>
        <span className="text-white font-black text-lg font-['Typodermic'] tracking-widest relative z-10"
              style={{
                textShadow: '2px 2px 0 rgba(0, 0, 0, 0.6), -1px -1px 0 rgba(0, 0, 0, 0.4)'
              }}>
          {currentPaymentStatus === 'paid' ? 'PAID' : 'UNPAID'}
        </span>
      </div>
      
      <div className="absolute top-4 left-4 flex space-x-2 z-20">
        <button 
          onClick={handlePrint}
          className="bg-[#FEF7DD] p-2 rounded-full shadow-md hover:bg-[#FFE5A0] transition-colors duration-200"
          title="Print Invoice"
        >
          <FaPrint className="text-gray-700 text-xl" />
        </button>
        {orderId && (
          <button 
            onClick={() => fetchPaymentStatus(orderId)}
            className="bg-blue-100 p-2 rounded-full shadow-md hover:bg-blue-200 transition-colors duration-200"
            title="Refresh Payment Status"
          >
            <svg className="w-5 h-5 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        )}
      </div>
      
      {/* Header Section */}
      <div className="flex items-center justify-between mb-8 border-b border-gray-200 pb-4">
        <div className="flex items-center space-x-4">
          <img src={guzeLogo} alt="Guze" className="h-16" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 font-['Typodermic']">INVOICE</h1>
            <p className="text-sm text-gray-600 font-['Typodermic']">Order #{orderId || 'N/A'}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-600 font-['Typodermic']">
            Date: {new Date().toLocaleDateString()}
          </p>
          <p className="text-sm text-gray-600 font-['Typodermic']">
            Payment Method: {paymentMethod?.toUpperCase() || 'CARD'}
          </p>
        </div>
    </div>

    <div className="space-y-6">
      {/* Customer Information */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-gray-800 font-bold font-['Typodermic'] text-lg">Bill To</h3>
            {isAuthenticated() && userAddress && (
              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                From Account
              </span>
            )}
          </div>
        <div className="space-y-1">
          <p className="text-gray-800 font-semibold font-['Typodermic'] text-base">
            {userAddress ? 
              `${userAddress.first_name || ''} ${userAddress.last_name || ''}` : 
              (formData?.firstName || user?.name || 'Guest')} {formData?.lastName || ''}
          </p>
          <p className="text-gray-700 font-medium font-['Typodermic'] text-sm">
            {userAddress?.email || formData?.email || user?.email || 'No email provided'}
          </p>
          <p className="text-gray-700 font-medium font-['Typodermic'] text-sm">
            {userAddress?.phone || formData?.phone || user?.phone || 'No phone provided'}
          </p>
        </div>
      </div>

      {/* Items Table */}
      <div>
        <h3 className="text-gray-800 mb-4 font-bold font-['Typodermic'] text-lg">Items</h3>
            {cartItems.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-300">
                  <th className="text-left py-3 px-2 font-bold text-gray-800 font-['Typodermic'] text-sm">Description</th>
                  <th className="text-center py-3 px-2 font-bold text-gray-800 font-['Typodermic'] text-sm">Qty</th>
                  <th className="text-right py-3 px-2 font-bold text-gray-800 font-['Typodermic'] text-sm">Unit Price</th>
                  <th className="text-right py-3 px-2 font-bold text-gray-800 font-['Typodermic'] text-sm">Total</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map((item, index) => (
                  <tr key={index} className="border-b border-gray-200">
                    <td className="py-3 px-2">
                      <div>
                        <p className="text-gray-800 font-semibold font-['Typodermic'] text-sm">{item.name}</p>
                    {item.description && (
                          <p className="text-gray-600 text-xs font-['Typodermic'] mt-1">{item.description}</p>
                    )}
                        <div className="flex gap-3 text-xs text-gray-500 mt-1">
                      {item.material && <span>Material: {item.material}</span>}
                      {item.size && <span>Size: {item.size}</span>}
                          <span>Washable: {item.washable ? 'Yes' : 'No'}</span>
                    </div>
                  </div>
                    </td>
                    <td className="text-center py-3 px-2">
                      <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">{item.quantity}</span>
                    </td>
                    <td className="text-right py-3 px-2">
                      {selectedCurrency !== 'RWF' ? (
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] text-gray-500 line-through">{(item.price || 0).toLocaleString()} {currency}</span>
                          <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                            {formatCurrencySync(item.price || 0, selectedCurrency)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                          {(item.price || 0).toLocaleString()} {currency}
                        </span>
                      )}
                    </td>
                    <td className="text-right py-3 px-2">
                      {selectedCurrency !== 'RWF' ? (
                        <div className="flex flex-col items-end">
                          <span className="text-[10px] text-gray-500 line-through">{((item.price || 0) * (item.quantity || 0)).toLocaleString()} {currency}</span>
                          <span className="text-gray-800 font-bold font-['Typodermic'] text-sm">
                            {formatCurrencySync((item.price || 0) * (item.quantity || 0), selectedCurrency)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-800 font-bold font-['Typodermic'] text-sm">
                          {((item.price || 0) * (item.quantity || 0)).toLocaleString()} {currency}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
                </div>
            ) : (
          <div className="text-center py-8 bg-gray-50 rounded-lg">
              <p className="text-gray-500 font-medium font-['Typodermic'] text-sm">No items in cart</p>
          </div>
        )}
      </div>

      {/* Shipping Address */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-gray-800 font-bold font-['Typodermic'] text-lg">Shipping Address</h3>
            {isAuthenticated() && userAddress && (
              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                From Account
              </span>
            )}
          </div>
          {isLoadingAddress ? (
            <p className="text-gray-500 font-medium font-['Typodermic'] text-sm">Loading address...</p>
          ) : userAddress ? (
          <div className="space-y-1">
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {userAddress.street_address || 'No address provided'}
              </p>
              {userAddress.street_address2 && (
              <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                  {userAddress.street_address2}
                </p>
              )}
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {userAddress.city || ''}{userAddress.city && userAddress.province ? ', ' : ''}{userAddress.province || ''}
              </p>
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {userAddress.country || 'No country specified'}
              </p>
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {userAddress.zip_code || 'No postal code provided'}
              </p>
          </div>
          ) : (
          <div className="space-y-1">
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {formData?.address || 'No address provided'}
              </p>
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {formData?.city || ''}{formData?.city && formData?.state ? ', ' : ''}{formData?.state || ''}
              </p>
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {formData?.country?.name || 'No country specified'}
              </p>
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
                {formData?.postalCode || 'No postal code provided'}
              </p>
          </div>
          )}
        </div>

        {/* Order Summary */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="text-gray-800 mb-4 font-bold font-['Typodermic'] text-lg">Order Summary</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-gray-200">
            <span className="text-gray-700 font-medium font-['Typodermic'] text-sm">
              Subtotal ({cartItems.length} items)
            </span>
            {selectedCurrency !== 'RWF' ? (
                  <div className="flex flex-col items-end">
                    <span className="text-xs line-through text-gray-500">
                      {(subtotal || cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)).toLocaleString()} {currency}
                    </span>
                    <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                      {convertedSubtotal || `${(subtotal || cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)).toLocaleString()} ${currency}`}
                    </span>
                  </div>
                ) : (
                  <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                    {(subtotal || cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)).toLocaleString()} {currency}
                  </span>
                )}
              </div>
          <div className="flex justify-between items-center py-2 border-b border-gray-200">
            <span className="text-gray-700 font-medium font-['Typodermic'] text-sm">Shipping</span>
            {selectedCurrency !== 'RWF' ? (
                  <div className="flex flex-col items-end">
                    {shipping > 0 ? (
                      <>
                        <span className="text-xs line-through text-gray-500">{shipping.toLocaleString()} {currency}</span>
                        <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                          {convertedShipping || `${shipping.toLocaleString()} ${currency}`}
                        </span>
                      </>
                    ) : (
                      <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">Free</span>
                    )}
                  </div>
                ) : (
                  <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                    {shipping > 0 ? `${shipping.toLocaleString()} ${currency}` : 'Free'}
                  </span>
                )}
          </div>
          <div className="flex justify-between items-center py-3 bg-yellow-100 rounded-lg px-3">
            <span className="font-bold text-gray-900 text-lg font-['Typodermic']">TOTAL</span>
            {selectedCurrency !== 'RWF' ? (
                  <div className="flex flex-col items-end">
                    <span className="text-xs line-through text-gray-500 font-normal">
                      {totalAmount || (cartItems.length > 0 ? cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString() + ' ' + currency : '0 ' + currency)}
                    </span>
                    <span className="font-bold text-gray-900 text-lg font-['Typodermic']">
                      {convertedTotal || totalAmount || (cartItems.length > 0 ? cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString() + ' ' + currency : '0 ' + currency)}
                    </span>
                  </div>
                ) : (
                  <span className="font-bold text-gray-900 text-lg font-['Typodermic']">
                    {totalAmount || (cartItems.length > 0 ? cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString() + ' ' + currency : '0 ' + currency)}
                  </span>
                )}
          </div>
          {selectedCurrency !== 'RWF' && (
            <p className="text-xs text-gray-500 text-center mt-2">
              {currencies.find(c => c.code === selectedCurrency)?.name}
            </p>
          )}
          </div>
          
          {/* Payment Status Indicator */}
        <div className={`mt-4 p-4 rounded-lg text-center font-bold text-sm ${
            currentPaymentStatus === 'paid' 
            ? 'bg-green-100 text-green-800 border-2 border-green-300' 
            : 'bg-red-100 text-red-800 border-2 border-red-300'
          }`}>
            <span className="flex items-center justify-center gap-2">
            <div className={`w-3 h-3 rounded-full ${
                currentPaymentStatus === 'paid' ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              Payment Status: {currentPaymentStatus === 'paid' ? 'PAID' : 'PENDING'}
            </span>
          </div>
      </div>

      {/* Footer */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <div className="text-center space-y-2">
          <p className="text-gray-800 font-bold text-lg font-['Typodermic']">
        THANK YOU FOR SHOPPING WITH US!
      </p>
          <p className="text-gray-600 text-sm font-medium font-['Typodermic']">
            For any questions, please contact support@guze.com
          </p>
          <div className="flex justify-center items-center space-x-4 mt-4 text-xs text-gray-500">
            <span>Invoice #{orderId || 'N/A'}</span>
            <span>•</span>
            <span>{new Date().toLocaleDateString()}</span>
            <span>•</span>
            <span>Guze Store</span>
          </div>
        </div>
        </div>
    </div>
  </div>
  );
};

export default Invoice;