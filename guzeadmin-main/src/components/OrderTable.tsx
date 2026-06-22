// *********************
// Role of the component: Order table component that displays the orders in a table
// Name of the component: OrderTable.tsx
// Developer: Aleksandar Kuzmanovic
// Version: 2.0
// Component call: <OrderTable />
// Input parameters: no input parameters
// Output: OrderTable component that displays the orders in a table with real data
// *********************

import { HiOutlineEye, HiOutlineX } from "react-icons/hi";
import { useEffect, useState } from "react";
import { getAllOrders, AdminOrder, updateOrderStatus, updatePaymentStatus, deleteOrder } from "../api/adminOrders";
import OrderDetailsModal from "./OrderDetailsModal";
import { formatFrw, formatMoney } from "../utils/currency";
import {
  TableActions,
  TableCellStack,
  TableCellUser,
  TableStatusBadge,
  getTableRowClass,
} from "./table";

interface OrderTableProps {
  searchTerm?: string;
  statusFilter?: string;
  paymentStatusFilter?: string;
}

const OrderTable = ({ searchTerm = "", statusFilter = "", paymentStatusFilter = "" }: OrderTableProps) => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ orderId: number; orderNumber: string } | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchOrders();
  }, [currentPage, searchTerm, statusFilter, paymentStatusFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await getAllOrders({ 
        page: currentPage, 
        limit: 10,
        search: searchTerm || undefined,
        status: statusFilter || undefined,
        payment_status: paymentStatusFilter || undefined
      });
      setOrders(data.orders);
      setTotalPages(data.pagination.totalPages);
    } catch (e: any) {
      setError(e.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (orderId: number, newStatus: string) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      await fetchOrders(); // Refresh the list
    } catch (e: any) {
      alert(e.message || "Failed to update order status");
    }
  };

  const handlePaymentStatusUpdate = async (orderId: number, newPaymentStatus: string) => {
    try {
      await updatePaymentStatus(orderId, newPaymentStatus);
      await fetchOrders(); // Refresh the list
    } catch (e: any) {
      alert(e.message || "Failed to update payment status");
    }
  };

  const handleViewOrder = (orderId: number) => {
    setSelectedOrderId(orderId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedOrderId(null);
  };

  const handleDeleteClick = (orderId: number, orderNumber: string) => {
    setDeleteConfirm({ orderId, orderNumber });
  };

  const handleDeleteCancel = () => {
    setDeleteConfirm(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;

    try {
      setDeletingOrderId(deleteConfirm.orderId);
      await deleteOrder(deleteConfirm.orderId);
      await fetchOrders(); // Refresh the list
      setDeleteSuccess(`Order ${deleteConfirm.orderNumber} deleted successfully`);
      setDeleteConfirm(null);
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setDeleteSuccess(null);
      }, 3000);
    } catch (e: any) {
      alert(e.message || 'Failed to delete order');
    } finally {
      setDeletingOrderId(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered':
      case 'completed':
        return 'dark:bg-green-900 bg-green-700 text-white font-semibold';
      case 'processing':
        return 'dark:bg-blue-900 bg-blue-700 text-white font-semibold';
      case 'pending':
        return 'dark:bg-yellow-900 bg-yellow-700 text-white font-semibold';
      case 'shipped':
        return 'dark:bg-indigo-900 bg-indigo-700 text-white font-semibold';
      case 'cancelled':
        return 'dark:bg-red-900 bg-red-700 text-white font-semibold';
      default:
        return 'dark:bg-primary-dark bg-gray-700 text-white font-semibold';
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return 'dark:bg-green-900 bg-green-700 text-white font-semibold';
      case 'pending':
        return 'dark:bg-yellow-900 bg-yellow-700 text-white font-semibold';
      case 'failed':
        return 'dark:bg-red-900 bg-red-700 text-white font-semibold';
      default:
        return 'dark:bg-primary-dark bg-gray-700 text-white font-semibold';
    }
  };

  if (loading) return <div className="mt-6">Loading orders...</div>;
  if (error) return <div className="mt-6 text-red-500">{error}</div>;

  return (
    <div className="mt-6">
      {/* Success Message */}
      {deleteSuccess && (
        <div className="mb-4 p-4 bg-green-100 dark:bg-green-900 border border-green-400 dark:border-green-700 text-green-700 dark:text-green-200 rounded-lg flex items-center justify-between">
          <span>{deleteSuccess}</span>
          <button
            onClick={() => setDeleteSuccess(null)}
            className="text-green-700 dark:text-green-200 hover:text-green-900 dark:hover:text-green-100"
          >
            <HiOutlineX className="h-5 w-5" />
          </button>
        </div>
      )}
      <div className="guze-table-section">
        <h3 className="guze-table-title">Orders ({orders.length})</h3>
        <div className="guze-table-scroll table-responsive">
          <table className="guze-table">
        <thead>
          <tr>
            <th className="guze-table-th-check" scope="col">
              <span className="sr-only">Select</span>
            </th>
            <th scope="col">Customer</th>
            <th scope="col">Order Status</th>
            <th scope="col">Payment Status</th>
            <th scope="col">Total</th>
            <th scope="col">Date</th>
            <th scope="col" className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className={getTableRowClass(order.status || order.payment_status)}>
              <td>
                <input type="checkbox" className="guze-table-checkbox" aria-label="Select order" />
              </td>
              <td>
                <TableCellUser
                  name={`${order.customer_first_name} ${order.customer_last_name}`}
                  subtitle={order.customer_email}
                  imageUrl={
                    order.profile_image
                      ? `https://backend.guzekustomz.com/profileImage/${order.profile_image}`
                      : undefined
                  }
                />
              </td>
              <td>
                <div className="flex flex-col gap-2">
                  <TableStatusBadge status={order.status} />
                  <select
                    value={order.status}
                    onChange={async (e) => {
                      const next = e.target.value;
                      try {
                        setUpdatingOrderId(order.id);
                        await handleStatusUpdate(order.id, next);
                      } finally {
                        setUpdatingOrderId(null);
                      }
                    }}
                    disabled={updatingOrderId === order.id}
                    className="text-xs bg-transparent border border-gray-600 rounded px-1 py-0.5 dark:text-secondary text-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="pending" className="text-primary ">Pending</option>
                    <option value="processing" className="text-primary ">Processing</option>
                    <option value="shipped" className="text-primary ">Shipped</option>
                    <option value="delivered" className="text-primary ">Delivered</option>
                    <option value="cancelled" className="text-primary ">Cancelled</option>
                  </select>
                </div>
              </td>
              <td>
                <div className="flex flex-col gap-2">
                  <TableStatusBadge status={order.payment_status} />
                  <select
                    value={order.payment_status}
                    onChange={(e) => handlePaymentStatusUpdate(order.id, e.target.value)}
                    className="text-xs bg-transparent border border-gray-600 rounded px-1 py-0.5 dark:text-secondary text-primary"
                  >
                    <option value="pending" className="text-primary ">Pending</option>
                    <option value="paid" className="text-primary ">Paid</option>
                    <option value="failed" className="text-primary ">Failed</option>
                  </select>
                </div>
              </td>
              <td>
                <TableCellStack
                  primary={
                    order.converted_currency && order.converted_total
                      ? formatMoney(order.converted_total, order.converted_currency)
                      : formatMoney(order.total, order.currency)
                  }
                  secondary={
                    order.converted_currency && order.converted_total
                      ? formatMoney(order.total, order.currency)
                      : undefined
                  }
                />
              </td>
              <td>
                <TableCellStack
                  primary={new Date(order.created_at).toLocaleDateString()}
                  secondary={new Date(order.created_at).toLocaleTimeString()}
                />
              </td>
              <td>
                <div className="guze-table-actions">
                  <TableActions
                    editTo={`/orders/${order.id}/edit`}
                    onDelete={() => handleDeleteClick(order.id, order.order_number)}
                  />
                  <button
                    type="button"
                    onClick={() => handleViewOrder(order.id)}
                    className="guze-table-action-view"
                    title="View order"
                  >
                    <HiOutlineEye className="text-base" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6 pt-4 border-t">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-full hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            ←
          </button>
          
          <div className="flex items-center gap-1">
            {[...Array(totalPages)].map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentPage(index + 1)}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-200 ${
                  currentPage === index + 1 
                    ? 'bg-blue-500 text-white' 
                    : 'hover:bg-secondary text-gray-600'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-2 rounded-full hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            →
          </button>
        </div>
      )}

      {/* Order Details Modal */}
      <OrderDetailsModal
        orderId={selectedOrderId}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
          <div className="relative bg-white dark:bg-primary-dark rounded-lg shadow-xl max-w-md w-full">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-primary/20 dark:border-secondary/20">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900">
                  <HiOutlineTrash className="h-6 w-6 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-primary dark:text-secondary">
                  Delete Order
                </h3>
              </div>
              <button
                onClick={handleDeleteCancel}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              >
                <HiOutlineX className="h-6 w-6" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                Are you sure you want to delete order <span className="font-semibold text-primary dark:text-secondary">{deleteConfirm.orderNumber}</span>?
              </p>
              <p className="text-sm text-red-600 dark:text-red-400 font-medium">
                This action cannot be undone and will also delete all associated order items.
              </p>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-primary/20 dark:border-secondary/20">
              <button
                onClick={handleDeleteCancel}
                disabled={deletingOrderId === deleteConfirm.orderId}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-sm font-medium rounded-md shadow-sm hover:bg-gray-300 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deletingOrderId === deleteConfirm.orderId}
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {deletingOrderId === deleteConfirm.orderId ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderTable;