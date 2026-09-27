

import { mediaUrl } from '../config/api';
import React, { useState, useEffect } from 'react';
import { HiOutlineX, HiOutlineMail } from 'react-icons/hi';
import { FaPrint, FaEye } from 'react-icons/fa';
import { getOrderById, sendInvoice, AdminOrder } from '../api/adminOrders';
import AdminInvoice from './AdminInvoice';
import ProductItemDetailsModal from './ProductItemDetailsModal';
import { formatMoney } from '../utils/currency';

interface OrderDetailsModalProps {
  orderId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

interface OrderDetails extends AdminOrder {
  order_items?: Array<{
    id: number;
    product_name: string;
    product_description: string;
    product_image: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    material: string;
    size: string;
    washable: boolean;
    // Currency conversion fields
    converted_currency?: string | null;
    converted_price?: number | null;
    converted_unit_price?: number | null;
    converted_total?: number | null;
    converted_total_price?: number | null;
  }>;
}

// Type helper for a single order item
type OrderItem = OrderDetails['order_items'] extends Array<infer U> ? U : never;

const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({ orderId, isOpen, onClose }) => {
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'details' | 'invoice'>('details');
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [selectedItem, setSelectedItem] = useState<OrderItem | null>(null);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);

  useEffect(() => {
    if (isOpen && orderId) {
      fetchOrderDetails();
    }
  }, [isOpen, orderId]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getOrderById(orderId!);
      setOrder(response.order);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch order details');
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvoice = async () => {
    if (!orderId) return;
    
    try {
      setSendingInvoice(true);
      await sendInvoice(orderId);
      alert('Invoice sent successfully!');
    } catch (err: any) {
      alert(err.message || 'Failed to send invoice');
    } finally {
      setSendingInvoice(false);
    }
  };

  const handleItemClick = (item: OrderDetails['order_items'][0]) => {
    setSelectedItem(item);
    setIsItemModalOpen(true);
  };

  const handleCloseItemModal = () => {
    setIsItemModalOpen(false);
    setSelectedItem(null);
  };

  const formatOrderDataForInvoice = (orderData: OrderDetails) => {
    return {
      id: orderData.id,
      orderNumber: orderData.order_number,
      status: orderData.status,
      total: orderData.total,
      subtotal: orderData.subtotal,
      shipping: orderData.shipping,
      currency: orderData.currency,
      // Currency conversion fields
      converted_currency: orderData.converted_currency,
      converted_subtotal: orderData.converted_subtotal,
      converted_shipping: orderData.converted_shipping,
      converted_discount: orderData.converted_discount,
      converted_total: orderData.converted_total,
      customerInfo: {
        firstName: orderData.customer_first_name,
        lastName: orderData.customer_last_name,
        email: orderData.customer_email,
        phone: orderData.customer_phone
      },
      shippingAddress: {
        address: orderData.shipping_address,
        city: orderData.shipping_city,
        state: orderData.shipping_state,
        country: orderData.shipping_country,
        postalCode: orderData.shipping_postal_code
      },
      paymentMethod: orderData.payment_method,
      items: orderData.order_items?.map(item => ({
        id: item.id,
        name: item.product_name,
        description: item.product_description,
        price: item.unit_price,
        quantity: item.quantity,
        material: item.material,
        size: item.size,
        washable: item.washable,
        image: item.product_image,
        // Currency conversion fields
        converted_currency: item.converted_currency,
        converted_price: item.converted_price,
        converted_unit_price: item.converted_unit_price,
        converted_total: item.converted_total,
        converted_total_price: item.converted_total_price
      })) || []
    };
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-primary-dark rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-primary/20 dark:border-secondary/20">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-bold text-primary dark:text-secondary">
              Order Details
            </h2>
            {order && (
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                #{order.order_number}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 hover:bg-secondary dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <HiOutlineX className="w-6 h-6 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-primary/20 dark:border-secondary/20">
          <button
            onClick={() => setActiveTab('details')}
            className={`px-6 py-3 text-sm font-medium ${
              activeTab === 'details'
                ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <FaEye className="inline mr-2" />
            Order Details
          </button>
          <button
            onClick={() => setActiveTab('invoice')}
            className={`px-6 py-3 text-sm font-medium ${
              activeTab === 'invoice'
                ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <FaPrint className="inline mr-2" />
            Invoice
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              <span className="ml-3 text-gray-600 dark:text-gray-400">Loading order details...</span>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="text-red-500 text-lg mb-4">{error}</div>
              <button
                onClick={fetchOrderDetails}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                Retry
              </button>
            </div>
          ) : order ? (
            <>
              {activeTab === 'details' && (
                <div className="space-y-6">
                  {/* Order Status and Actions */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                        order.status === 'completed' ? 'bg-green-100 text-green-800' :
                        order.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                        order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {order.status.toUpperCase()}
                      </div>
                      <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                        order.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                        order.payment_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        Payment: {order.payment_status.toUpperCase()}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleSendInvoice}
                        disabled={sendingInvoice}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                      >
                        <HiOutlineMail className="w-4 h-4" />
                        {sendingInvoice ? 'Sending...' : 'Send Invoice'}
                      </button>
                    </div>
                  </div>

                  {/* Customer Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-primary-dark p-4 rounded-lg border border-primary/20 dark:border-secondary/20">
                      <h3 className="text-lg font-semibold text-primary dark:text-secondary mb-3">Customer Information</h3>
                      <div className="space-y-2">
                        <p><span className="font-medium">Name:</span> {order.customer_first_name} {order.customer_last_name}</p>
                        <p><span className="font-medium">Email:</span> {order.customer_email}</p>
                        <p><span className="font-medium">Phone:</span> {order.customer_phone}</p>
                        {order.user_name && (
                          <p><span className="font-medium">Account:</span> {order.user_name} ({order.user_email})</p>
                        )}
                      </div>
                    </div>

                    <div className="bg-white dark:bg-primary-dark p-4 rounded-lg border border-primary/20 dark:border-secondary/20">
                      <h3 className="text-lg font-semibold text-primary dark:text-secondary mb-3">Order Information</h3>
                      <div className="space-y-2">
                        <p><span className="font-medium">Order Number:</span> {order.order_number}</p>
                        <p><span className="font-medium">Payment Method:</span> {order.payment_method}</p>
                        <p><span className="font-medium">Created:</span> {order.created_at ? new Date(order.created_at).toLocaleString() : 'N/A'}</p>
                        <p><span className="font-medium">Updated:</span> {order.updated_at ? new Date(order.updated_at).toLocaleString() : 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Shipping Address */}
                  <div className="bg-white dark:bg-primary-dark p-4 rounded-lg border border-primary/20 dark:border-secondary/20">
                    <h3 className="text-lg font-semibold text-primary dark:text-secondary mb-3">Shipping Address</h3>
                    <div className="text-primary dark:text-secondary">
                      <p>{order.shipping_address}</p>
                      <p>{order.shipping_city}, {order.shipping_state} {order.shipping_postal_code}</p>
                      <p>{order.shipping_country}</p>
                    </div>
                  </div>

                  {/* Order Items */}
                  {order.order_items && order.order_items.length > 0 && (
                    <div className="bg-white dark:bg-primary-dark p-4 rounded-lg border border-primary/20 dark:border-secondary/20">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-lg font-semibold text-primary dark:text-secondary">Order Items</h3>
                        <span className="text-xs text-primary/70 dark:text-secondary/80 italic">
                          Click on any product to view details
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-primary/20 dark:border-secondary/20">
                              <th className="text-left py-2">Product</th>
                              <th className="text-left py-2">Quantity</th>
                              <th className="text-left py-2">Unit Price</th>
                              <th className="text-left py-2">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {order.order_items.map((item, index) => (
                              <tr 
                                key={item.id || `item-${index}`} 
                                className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer"
                                onClick={() => handleItemClick(item)}
                              >
                                <td className="py-3">
                                  <div className="flex items-center gap-3">
                                    {item.product_image && (
                                      <img
                                        src={mediaUrl(`productImage/${item.product_image}`) || ''}
                                        alt={item.product_name}
                                        className="w-12 h-12 object-cover rounded"
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement;
                                          target.style.display = 'none';
                                        }}
                                      />
                                    )}
                                    <div>
                                      <p className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
                                        {item.product_name}
                                      </p>
                                    {item.product_description && (
                                        <p className="text-gray-500 text-xs line-clamp-1">{item.product_description}</p>
                                    )}
                                    <div className="flex gap-4 text-xs text-gray-500 mt-1">
                                      {item.material && <span>Material: {item.material}</span>}
                                      {item.size && <span>Size: {item.size}</span>}
                                      <span>Washable: {item.washable ? 'Yes' : 'No'}</span>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3">{item.quantity}</td>
                                <td className="py-3">
                                  {item.converted_currency && item.converted_unit_price ? (
                                    <div className="flex flex-col">
                                      <span className="font-medium">{formatMoney(item.converted_unit_price, item.converted_currency)}</span>
                                      <span className="text-xs text-gray-500 line-through">{formatMoney(item.unit_price, order.currency)}</span>
                                    </div>
                                  ) : (
                                    <span>{formatMoney(item.unit_price, order.currency)}</span>
                                  )}
                                </td>
                                <td className="py-3 font-medium">
                                  {item.converted_currency && item.converted_total_price ? (
                                    <div className="flex flex-col">
                                      <span className="font-medium">{formatMoney(item.converted_total_price, item.converted_currency)}</span>
                                      <span className="text-xs text-gray-500 line-through">{formatMoney(item.total_price, order.currency)}</span>
                                    </div>
                                  ) : (
                                    <span>{formatMoney(item.total_price, order.currency)}</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Order Summary */}
                  <div className="bg-white dark:bg-primary-dark p-4 rounded-lg border border-primary/20 dark:border-secondary/20">
                    <h3 className="text-lg font-semibold text-primary dark:text-secondary mb-3">Order Summary</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        {order.converted_currency && order.converted_subtotal ? (
                          <div className="flex flex-col items-end">
                            <span className="font-medium">{formatMoney(order.converted_subtotal, order.converted_currency)}</span>
                            <span className="text-xs text-gray-500 line-through">{formatMoney(order.subtotal, order.currency)}</span>
                          </div>
                        ) : (
                          <span>{formatMoney(order.subtotal, order.currency)}</span>
                        )}
                      </div>
                      <div className="flex justify-between">
                        <span>Shipping:</span>
                        {order.converted_currency && order.converted_shipping !== null ? (
                          <div className="flex flex-col items-end">
                            {(order.shipping || 0) > 0 ? (
                              <>
                                <span className="font-medium">{formatMoney(order.converted_shipping, order.converted_currency)}</span>
                                <span className="text-xs text-gray-500 line-through">{formatMoney(order.shipping, order.currency)}</span>
                              </>
                            ) : (
                              <span>Free</span>
                            )}
                          </div>
                        ) : (
                          <span>{(order.shipping || 0) > 0 ? formatMoney(order.shipping, order.currency) : 'Free'}</span>
                        )}
                      </div>
                      <div className="flex justify-between text-lg font-bold border-t border-primary/20 dark:border-secondary/20 pt-2">
                        <span>Total:</span>
                        {order.converted_currency && order.converted_total ? (
                          <div className="flex flex-col items-end">
                            <span className="font-bold">{formatMoney(order.converted_total, order.converted_currency)}</span>
                            <span className="text-xs text-gray-500 line-through">{formatMoney(order.total, order.currency)}</span>
                          </div>
                        ) : (
                          <span>{formatMoney(order.total, order.currency)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'invoice' && (
                <div className="flex justify-center">
                  <div className="w-full max-w-4xl">
                    <AdminInvoice 
                      orderData={formatOrderDataForInvoice(order)}
                      paymentStatus={order.payment_status}
                    />
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>

      {/* Product Item Details Modal */}
      <ProductItemDetailsModal
        item={selectedItem}
        currency={order?.currency || 'RWF'}
        isOpen={isItemModalOpen}
        onClose={handleCloseItemModal}
      />
    </div>
  );
};

export default OrderDetailsModal;
