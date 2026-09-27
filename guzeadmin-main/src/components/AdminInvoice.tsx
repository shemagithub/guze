import { API_BASE_URL } from '../config/api';
import React, { useState, useEffect, useRef } from 'react';
import { FaPrint } from 'react-icons/fa';
import guzeLogo from '../assets/img/img-guze-menu-logo.png';
import { formatMoney } from '../utils/currency';

interface OrderData {
  id: number;
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  shipping: number;
  currency: string;
  // Currency conversion fields
  converted_currency?: string | null;
  converted_subtotal?: number | null;
  converted_shipping?: number | null;
  converted_discount?: number | null;
  converted_total?: number | null;
  customerInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  shippingAddress: {
    address: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  paymentMethod: string;
  items: Array<{
    id: number;
    name: string;
    description: string;
    price: number;
    quantity: number;
    material: string;
    size: string;
    washable: boolean;
    image: string;
    // Currency conversion fields
    converted_currency?: string | null;
    converted_price?: number | null;
    converted_unit_price?: number | null;
    converted_total?: number | null;
    converted_total_price?: number | null;
  }>;
}

interface AdminInvoiceProps {
  orderData: OrderData;
  paymentStatus?: string;
}

const AdminInvoice: React.FC<AdminInvoiceProps> = ({ orderData, paymentStatus = 'pending' }) => {
  const [currentPaymentStatus, setCurrentPaymentStatus] = useState(paymentStatus);
  const [orderId, setOrderId] = useState<number | null>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);

  // Update payment status when prop changes
  useEffect(() => {
    setCurrentPaymentStatus(paymentStatus);
  }, [paymentStatus]);

  // Set order ID from orderData
  useEffect(() => {
    if (orderData?.id) {
      setOrderId(orderData.id);
    }
  }, [orderData]);

  // Fetch current payment status from database
  const fetchPaymentStatus = async (orderId: number) => {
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

  const handlePrint = () => {
    window.print();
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
          className="bg-secondary p-2 rounded-full shadow-md hover:bg-accent/30 transition-colors duration-200"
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
            <p className="text-sm text-gray-600 font-['Typodermic']">Order #{orderData.orderNumber}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-600 font-['Typodermic']">
            Date: {new Date().toLocaleDateString()}
          </p>
          <p className="text-sm text-gray-600 font-['Typodermic']">
            Payment Method: {orderData.paymentMethod?.toUpperCase() || 'CARD'}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Customer Information */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-gray-800 font-bold font-['Typodermic'] text-lg">Bill To</h3>
          </div>
          <div className="space-y-1">
            <p className="text-gray-800 font-semibold font-['Typodermic'] text-base">
              {orderData.customerInfo.firstName} {orderData.customerInfo.lastName}
            </p>
            <p className="text-gray-700 font-medium font-['Typodermic'] text-sm">
              {orderData.customerInfo.email}
            </p>
            <p className="text-gray-700 font-medium font-['Typodermic'] text-sm">
              {orderData.customerInfo.phone}
            </p>
          </div>
        </div>

        {/* Items Table */}
        <div>
          <h3 className="text-gray-800 mb-4 font-bold font-['Typodermic'] text-lg">Items</h3>
          {orderData.items.length > 0 ? (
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
                  {orderData.items.map((item, index) => (
                    <tr key={item.id || `item-${index}`} className="border-b border-gray-200">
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
                        <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">{item.quantity || 0}</span>
                      </td>
                      <td className="text-right py-3 px-2">
                        {item.converted_currency && item.converted_unit_price ? (
                          <div className="flex flex-col items-end">
                            <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                              {formatMoney(item.converted_unit_price, item.converted_currency)}
                            </span>
                            <span className="text-xs text-gray-500 line-through">
                              {formatMoney(item.price, orderData.currency)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                            {formatMoney(item.price, orderData.currency)}
                          </span>
                        )}
                      </td>
                      <td className="text-right py-3 px-2">
                        {item.converted_currency && item.converted_total_price ? (
                          <div className="flex flex-col items-end">
                            <span className="text-gray-800 font-bold font-['Typodermic'] text-sm">
                              {formatMoney(item.converted_total_price, item.converted_currency)}
                            </span>
                            <span className="text-xs text-gray-500 line-through">
                              {formatMoney((item.price || 0) * (item.quantity || 0), orderData.currency)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-800 font-bold font-['Typodermic'] text-sm">
                            {formatMoney((item.price || 0) * (item.quantity || 0), orderData.currency)}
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
              <p className="text-gray-500 font-medium font-['Typodermic'] text-sm">No items in order</p>
            </div>
          )}
        </div>

        {/* Shipping Address */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-3">
            <h3 className="text-gray-800 font-bold font-['Typodermic'] text-lg">Shipping Address</h3>
          </div>
          <div className="space-y-1">
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
              {orderData.shippingAddress.address}
            </p>
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
              {orderData.shippingAddress.city}, {orderData.shippingAddress.state} {orderData.shippingAddress.postalCode}
            </p>
            <p className="text-gray-800 font-medium font-['Typodermic'] text-sm">
              {orderData.shippingAddress.country}
            </p>
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-gray-800 mb-4 font-bold font-['Typodermic'] text-lg">Order Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-700 font-medium font-['Typodermic'] text-sm">
                Subtotal ({orderData.items.length} items)
              </span>
              {orderData.converted_currency && orderData.converted_subtotal ? (
                <div className="flex flex-col items-end">
                  <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                    {formatMoney(orderData.converted_subtotal, orderData.converted_currency)}
                  </span>
                  <span className="text-xs text-gray-500 line-through">
                    {formatMoney(orderData.subtotal, orderData.currency)}
                  </span>
                </div>
              ) : (
                <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                  {formatMoney(orderData.subtotal, orderData.currency)}
                </span>
              )}
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-200">
              <span className="text-gray-700 font-medium font-['Typodermic'] text-sm">Shipping</span>
              {orderData.converted_currency && orderData.converted_shipping !== null ? (
                <div className="flex flex-col items-end">
                  {(orderData.shipping || 0) > 0 ? (
                    <>
                      <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                        {formatMoney(orderData.converted_shipping, orderData.converted_currency)}
                      </span>
                      <span className="text-xs text-gray-500 line-through">
                        {formatMoney(orderData.shipping, orderData.currency)}
                      </span>
                    </>
                  ) : (
                    <span>Free</span>
                  )}
                </div>
              ) : (
                <span className="text-gray-800 font-semibold font-['Typodermic'] text-sm">
                  {(orderData.shipping || 0) > 0 ? formatMoney(orderData.shipping, orderData.currency) : 'Free'}
                </span>
              )}
            </div>
            <div className="flex justify-between items-center py-3 bg-yellow-100 rounded-lg px-3">
              <span className="font-bold text-gray-900 text-lg font-['Typodermic']">TOTAL</span>
              {orderData.converted_currency && orderData.converted_total ? (
                <div className="flex flex-col items-end">
                  <span className="font-bold text-gray-900 text-lg font-['Typodermic']">
                    {formatMoney(orderData.converted_total, orderData.converted_currency)}
                  </span>
                  <span className="text-xs text-gray-500 line-through">
                    {formatMoney(orderData.total, orderData.currency)}
                  </span>
                </div>
              ) : (
                <span className="font-bold text-gray-900 text-lg font-['Typodermic']">
                  {formatMoney(orderData.total, orderData.currency)}
                </span>
              )}
            </div>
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
              <span>Invoice #{orderData.orderNumber}</span>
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

export default AdminInvoice;
