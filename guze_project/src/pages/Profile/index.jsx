import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaUser, FaBox, FaMapMarkerAlt, FaHeart, FaCreditCard, FaLock, FaHistory, FaSignOutAlt, FaTrash, FaShieldAlt, FaMobileAlt, FaChevronDown, FaChevronUp, FaChevronLeft, FaChevronRight, FaStar, FaShoppingCart, FaCartPlus, FaCamera, FaEdit, FaSave, FaTimes, FaEye, FaEyeSlash, FaDesktop, FaMobile, FaTablet, FaGlobe, FaCheckCircle, FaTimesCircle, FaCalendarAlt, FaClock, FaClipboardList } from 'react-icons/fa';
import Profile from "~assets/img/img-gitanu-png.png"
import { useAuth } from '~contexts/AuthContext';
import { getUserProfile, updateUserProfile, changePassword, deleteAccount, listAddresses, createAddress, updateAddress, removeAddress } from '~api/userService.js';
import { getLoginHistory, getLoginStats } from '~api/loginHistoryService.js';
import { toast } from 'react-hot-toast';
import { countries } from '~components/form/Paymentinformation.jsx';
import { formatCurrencySync, formatFrw, getSelectedCurrency, currencies } from "~components/CurrencySelector";
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import OrderProgress from '~components/OrderProgress';
import CustomOrderPayModal, {
  formatCustomOrderAmount,
  downloadCustomOrderReceipt,
} from '~components/CustomOrderPayModal';
import PhoneInput from '~components/PhoneInput';
import { isCustomOrderPaymentDue, getCustomOrderDisplayStatus } from '~utils/customOrderPayment';
import { API_BASE_URL, IMAGE_BASE, PRODUCT_IMAGE_BASE, GALLERY_IMAGE_BASE, HERO_IMAGE_BASE, BACKEND_ORIGIN } from '~config/api';

const ITEMS_PER_PAGE = 5;
const WISHLIST_PER_PAGE = 6;
const REVIEWS_PER_PAGE = 5;
const ORDERS_PER_PAGE = 5;

// Price Display Component
const PriceDisplay = ({ price }) => {
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');

  useEffect(() => {
    const updateCurrency = () => {
      setSelectedCurrency(getSelectedCurrency());
    };

    updateCurrency();

    const handleCurrencyUpdate = () => {
      updateCurrency();
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
    };
  }, []);

  if (selectedCurrency !== 'RWF') {
    const priceNum = parseFloat(String(price).replace(/,/g, '')) || 0;
    return (
      <div className="flex flex-col">
        <span className="text-xs text-gray-500 line-through">{formatFrw(price)}</span>
        <span className="font-bold text-gray-900">{formatCurrencySync(priceNum, selectedCurrency)}</span>
      </div>
    );
  }

  return <span className="font-bold text-gray-900">{formatFrw(price)}</span>;
};

const ReturnSection = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [returns, setReturns] = useState([]);
  const [orderId, setOrderId] = useState('');
  const [orderItemId, setOrderItemId] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [myOrders, setMyOrders] = useState([]);
  const [isLoadingMyOrders, setIsLoadingMyOrders] = useState(false);

  const loadMyReturns = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) { setReturns([]); return; }
      const res = await fetch(`${API_BASE_URL}/returns/me`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setReturns(Array.isArray(data.items) ? data.items : []);
    } catch {
      setReturns([]);
    }
  };

  useEffect(() => { loadMyReturns(); }, []);

  useEffect(() => {
    const loadMyOrders = async () => {
      try {
        setIsLoadingMyOrders(true);
        const token = localStorage.getItem('token');
        if (!token) { setMyOrders([]); return; }
        const res = await fetch(`${API_BASE_URL}/orders/user/orders`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (!res.ok) { setMyOrders([]); return; }
        const data = await res.json();
        // API returns { orders: [...] } in many endpoints in this project
        const orders = Array.isArray(data.orders) ? data.orders : (Array.isArray(data) ? data : []);
        setMyOrders(orders);
      } catch (err) {
        setMyOrders([]);
      } finally {
        setIsLoadingMyOrders(false);
      }
    };

    loadMyOrders();
  }, []);

  const submitReturn = async (e) => {
    e.preventDefault();
    if (!orderId || !reason.trim()) {
      toast.error('Order and reason are required');
      return;
    }
    try {
      setIsSubmitting(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/returns`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: Number(orderId), order_item_id: orderItemId ? Number(orderItemId) : null, reason, details })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit return');
      toast.success('Return request submitted');
      setOrderId('');
      setOrderItemId('');
      setReason('');
      setDetails('');
      loadMyReturns();
    } catch (err) {
      toast.error(err.message || 'Failed to submit return');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submitReturn} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
        <div>
          <label className="block text-sm mb-1">Order ID *</label>
          {isLoadingMyOrders ? (
            <div className="w-full px-3 py-2 border rounded text-sm text-gray-500">Loading orders...</div>
          ) : (myOrders && myOrders.length > 0) ? (
            <select
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="w-full px-3 py-2 border rounded bg-white"
            >
              <option value="">Select an order</option>
              {myOrders.map(o => (
                <option key={o.id} value={o.id} className="text-gray-800">
                  {o.order_number ? `#${o.order_number}` : `#${o.id}`} {o.created_at ? `— ${new Date(o.created_at).toLocaleDateString()}` : ''}
                </option>
              ))}
            </select>
          ) : (
            <input value={orderId} onChange={(e)=>setOrderId(e.target.value)} className="w-full px-3 py-2 border rounded" placeholder="e.g. 123" />
          )}
        </div>
        <div>
          <label className="block text-sm mb-1">Order Item ID</label>
          <input value={orderItemId} onChange={(e)=>setOrderItemId(e.target.value)} className="w-full px-3 py-2 border rounded" placeholder="optional" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm mb-1">Reason *</label>
          <input value={reason} onChange={(e)=>setReason(e.target.value)} className="w-full px-3 py-2 border rounded" placeholder="Reason for return" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm mb-1">Details</label>
          <textarea value={details} onChange={(e)=>setDetails(e.target.value)} className="w-full px-3 py-2 border rounded" rows={3} placeholder="Additional details" />
        </div>
        <div className="md:col-span-2 flex justify-end">
          <button disabled={isSubmitting} className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600">
            {isSubmitting ? 'Submitting...' : 'Submit Return'}
          </button>
        </div>
      </form>

      <div>
        <h3 className="text-lg font-semibold mb-2">My Return Requests</h3>
        {returns.length === 0 ? (
          <div className="text-gray-500">No return requests yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border px-3 py-2 text-left text-sm">ID</th>
                  <th className="border px-3 py-2 text-left text-sm">Order</th>
                  <th className="border px-3 py-2 text-left text-sm">Item</th>
                  <th className="border px-3 py-2 text-left text-sm">Reason</th>
                  <th className="border px-3 py-2 text-left text-sm">Status</th>
                  <th className="border px-3 py-2 text-left text-sm">Created</th>
                </tr>
              </thead>
              <tbody>
                {returns.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="border px-3 py-2 text-sm">{r.id}</td>
                    <td className="border px-3 py-2 text-sm">{r.order_id}</td>
                    <td className="border px-3 py-2 text-sm">{r.order_item_id || '—'}</td>
                    <td className="border px-3 py-2 text-sm">{r.reason}</td>
                    <td className="border px-3 py-2 text-sm"><span className="px-2 py-1 rounded bg-gray-100">{r.status}</span></td>
                    <td className="border px-3 py-2 text-sm">{new Date(r.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const ProfilePage = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
    }
    if (location.state?.paidOrderId) {
      setRecentlyPaidOrderId(location.state.paidOrderId);
    }
  }, [location.state?.activeTab, location.state?.paidOrderId]);
  const [activeTab, setActiveTab] = useState(() => location.state?.activeTab || 'overview');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [wishlistPage, setWishlistPage] = useState(1);
  const [isReviewsOpen, setIsReviewsOpen] = useState(false);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [myRatedProducts, setMyRatedProducts] = useState([]);
  const [isLoadingMyRatings, setIsLoadingMyRatings] = useState(false);
  
  // User data states — seed from auth so the page never blocks on a full-page loader
  const [userData, setUserData] = useState(user || null);
  const [error, setError] = useState('');
  
  // Edit mode states
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || ''
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(
    user?.profile_image ? `${BACKEND_ORIGIN}/profileImage/${user.profile_image}` : null
  );

  // Security states
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false
  });

  // Delete account confirmation
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Addresses state
  const [addresses, setAddresses] = useState([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    street_address: '',
    street_address2: '',
    country: '',
    province: '',
    zip_code: '',
    city: ''
  });

  // Cart and Wishlist state
  const [cartItems, setCartItems] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [isLoadingCart, setIsLoadingCart] = useState(false);
  const [isLoadingWishlist, setIsLoadingWishlist] = useState(false);
  
  // Orders state
  const [orders, setOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersPage, setOrdersPage] = useState(1);
  
  // Login History states
  const [loginHistory, setLoginHistory] = useState([]);
  const [isLoadingLoginHistory, setIsLoadingLoginHistory] = useState(false);
  const [loginHistoryPage, setLoginHistoryPage] = useState(1);
  const [loginStats, setLoginStats] = useState(null);
  const [isLoadingLoginStats, setIsLoadingLoginStats] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);

  // Custom Orders state (for customer custom order status)
  const [customOrders, setCustomOrders] = useState([]);
  const [isLoadingCustomOrders, setIsLoadingCustomOrders] = useState(false);
  const [customOrdersError, setCustomOrdersError] = useState('');
  const [payModalOrder, setPayModalOrder] = useState(null);
  const [recentlyPaidOrderId, setRecentlyPaidOrderId] = useState(null);

  // Fetch user data on component mount
  useEffect(() => {
    fetchUserData();
    fetchAddresses();
    fetchCartItems();
    fetchWishlistItems();
    fetchMyRatings();
    fetchOrders();
    fetchLoginHistory();
    fetchLoginStats();
    fetchCustomOrders();
  }, []);

  // If auth user arrives after mount (or before API), paint profile immediately
  useEffect(() => {
    if (!user) return;
    setUserData((prev) => prev || user);
    setEditForm((prev) => ({
      name: prev.name || user.name || '',
      email: prev.email || user.email || '',
      phone: prev.phone || user.phone || '',
    }));
    if (user.profile_image) {
      setProfilePicturePreview((prev) => prev || `${BACKEND_ORIGIN}/profileImage/${user.profile_image}`);
    }
  }, [user]);

  useEffect(() => {
    const openPayOrderId = location.state?.openPayOrderId;
    if (!openPayOrderId || isLoadingCustomOrders) return;
    const target = customOrders.find((o) => Number(o.id) === Number(openPayOrderId));
    if (target && isCustomOrderPaymentDue(target)) {
      setActiveTab('custom-orders');
      setPayModalOrder(target);
    }
  }, [location.state?.openPayOrderId, customOrders, isLoadingCustomOrders]);

  useEffect(() => {
    const onPaid = () => fetchCustomOrders();
    window.addEventListener('guze:custom-order-paid', onPaid);
    return () => window.removeEventListener('guze:custom-order-paid', onPaid);
  }, []);

  useEffect(() => {
    const onRatingsUpdated = () => fetchMyRatings();
    window.addEventListener('ratings:updated', onRatingsUpdated);
    return () => window.removeEventListener('ratings:updated', onRatingsUpdated);
  }, []);
  const fetchMyRatings = async () => {
    try {
      setIsLoadingMyRatings(true);
      const token = localStorage.getItem('token');
      if (!token) { setMyRatedProducts([]); return; }
      const res = await fetch(`${API_BASE_URL}/products/me/ratings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) { setMyRatedProducts([]); return; }
      const data = await res.json();
      const items = (data.items || []).map(r => ({
        id: r.productId,
        name: r.title,
        price: r.price,
        rating: r.rating,
        comment: r.comment || null,
        image: r.frontimage ? `${IMAGE_BASE}${r.frontimage}` : null,
        updated_at: r.updated_at
      }));
      setMyRatedProducts(items);
    } catch {
      setMyRatedProducts([]);
    } finally {
      setIsLoadingMyRatings(false);
    }
  };

  // Listen for cart and wishlist updates
  useEffect(() => {
    const handleCartUpdate = () => fetchCartItems();
    const handleWishlistUpdate = () => fetchWishlistItems();
    
    window.addEventListener('cart:updated', handleCartUpdate);
    window.addEventListener('wishlist:updated', handleWishlistUpdate);
    
    return () => {
      window.removeEventListener('cart:updated', handleCartUpdate);
      window.removeEventListener('wishlist:updated', handleWishlistUpdate);
    };
  }, []);

  const fetchUserData = async () => {
    try {
      const response = await getUserProfile();
      setUserData(response.user);
      setError('');
      
      // Initialize edit form with current user data
      setEditForm({
        name: response.user.name || '',
        email: response.user.email || '',
        phone: response.user.phone || ''
      });
      
      // Prefill address form basic identity fields from logged-in user (only if empty)
      const fullName = (response.user.name || '').trim();
      let firstNameFromUser = '';
      let lastNameFromUser = '';
      if (fullName) {
        const parts = fullName.split(/\s+/);
        firstNameFromUser = parts[0] || '';
        lastNameFromUser = parts.slice(1).join(' ') || '';
      }
      setNewAddress(prev => ({
        ...prev,
        first_name: prev.first_name || firstNameFromUser,
        last_name: prev.last_name || lastNameFromUser,
        email: prev.email || response.user.email || '',
        phone: prev.phone || response.user.phone || ''
      }));
      
      // Set profile picture preview if exists
      if (response.user.profile_image) {
        setProfilePicturePreview(`${BACKEND_ORIGIN}/profileImage/${response.user.profile_image}`);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      // Keep showing auth/cached user data; only hard-fail if we have nothing to render
      if (!user && !userData) {
        setError('Failed to load user data');
      }
      toast.error('Failed to refresh profile data');
    }
  };

  const fetchAddresses = async () => {
    try {
      setIsLoadingAddresses(true);
      const res = await listAddresses();
      setAddresses(res.addresses || []);
    } catch (e) {
      console.error('Error loading addresses:', e);
      toast.error(e.message || 'Failed to load addresses');
    } finally {
      setIsLoadingAddresses(false);
    }
  };

  const fetchCartItems = async () => {
    try {
      setIsLoadingCart(true);
      const token = localStorage.getItem('token');
      if (!token) {
        setCartItems([]);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/cart`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) {
        setCartItems([]);
        return;
      }

      const data = await response.json();
      const items = (data.items || []).map(item => ({
        id: item.productId,
        name: item.title || 'Product',
        price: item.price,
        quantity: item.quantity,
        image: item.frontimage ? `${IMAGE_BASE}${item.frontimage}` : null,
        images: [
          item.frontimage ? `${IMAGE_BASE}${item.frontimage}` : null,
          item.image1 ? `${IMAGE_BASE}${item.image1}` : null,
          item.image2 ? `${IMAGE_BASE}${item.image2}` : null,
          item.image3 ? `${IMAGE_BASE}${item.image3}` : null,
          item.image4 ? `${IMAGE_BASE}${item.image4}` : null,
        ].filter(Boolean)
      }));
      
      setCartItems(items);
    } catch (error) {
      console.error('Error fetching cart items:', error);
      setCartItems([]);
    } finally {
      setIsLoadingCart(false);
    }
  };

  const fetchWishlistItems = async () => {
    try {
      setIsLoadingWishlist(true);
      const token = localStorage.getItem('token');
      if (!token) {
        setWishlistItems([]);
        return;
      }

      // First get wishlist product IDs
      const wishlistResponse = await fetch(`${API_BASE_URL}/wishlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!wishlistResponse.ok) {
        setWishlistItems([]);
        return;
      }

      const wishlistData = await wishlistResponse.json();
      const productIds = wishlistData.items || [];
      
      if (productIds.length === 0) {
        setWishlistItems([]);
        return;
      }

      // Then get product details
      const productsResponse = await fetch(`${API_BASE_URL}/products`);
      const products = await productsResponse.json();
      
      const idSet = new Set(productIds);
      const items = (Array.isArray(products) ? products : [])
        .filter(p => idSet.has(p.id))
        .map(p => ({
          id: p.id,
          name: p.title || 'Product',
          price: p.price,
          image: p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : null,
          images: [
            p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : null,
            p.image1 ? `${IMAGE_BASE}${p.image1}` : null,
            p.image2 ? `${IMAGE_BASE}${p.image2}` : null,
            p.image3 ? `${IMAGE_BASE}${p.image3}` : null,
            p.image4 ? `${IMAGE_BASE}${p.image4}` : null,
          ].filter(Boolean),
          category: p.category || 'General'
        }));
      
      setWishlistItems(items);
    } catch (error) {
      console.error('Error fetching wishlist items:', error);
      setWishlistItems([]);
    } finally {
      setIsLoadingWishlist(false);
    }
  };

  const fetchOrders = async () => {
    try {
      setIsLoadingOrders(true);
      const token = localStorage.getItem('token');
      if (!token) {
        setOrders([]);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/orders/user/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) {
        setOrders([]);
        return;
      }

      const data = await response.json();
      const ordersData = data.orders || [];
      
      // Format orders with proper structure and null checks using correct field names
      const formattedOrders = ordersData.map(order => ({
        id: order.id || 0,
        orderNumber: order.order_number || `#${order.id || 'N/A'}`,
        status: order.payment_status || 'pending',
        orderStatus: order.status || 'pending',
        total: parseFloat(order.total) || 0,
        subtotal: parseFloat(order.subtotal) || 0,
        shipping: parseFloat(order.shipping) || 0,
        currency: order.currency || 'RWF',
        createdAt: order.created_at || new Date().toISOString(),
        updatedAt: order.updated_at || new Date().toISOString(),
        items: order.order_items || [],
        customerInfo: {
          firstName: order.customer_first_name || '',
          lastName: order.customer_last_name || '',
          email: order.customer_email || '',
          phone: order.customer_phone || ''
        },
        shippingAddress: {
          address: order.shipping_address || '',
          city: order.shipping_city || '',
          state: order.shipping_state || '',
          country: order.shipping_country || '',
          postalCode: order.shipping_postal_code || ''
        },
        billingAddress: {
          address: order.billing_address || '',
          city: order.billing_city || '',
          state: order.billing_state || '',
          country: order.billing_country || '',
          postalCode: order.billing_postal_code || ''
        },
        paymentMethod: order.payment_method || 'Unknown'
      }));
      
      setOrders(formattedOrders);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setOrders([]);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  // Fetch login history
  const fetchLoginHistory = async () => {
    try {
      setIsLoadingLoginHistory(true);
      const data = await getLoginHistory(loginHistoryPage, 10);
      
      if (data.success) {
        setLoginHistory(data.data.logins);
      }
    } catch (error) {
      console.error('Error fetching login history:', error);
      setLoginHistory([]);
    } finally {
      setIsLoadingLoginHistory(false);
    }
  };

  // Fetch login statistics
  const fetchLoginStats = async () => {
    try {
      setIsLoadingLoginStats(true);
      const data = await getLoginStats();
      
      if (data.success) {
        setLoginStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching login statistics:', error);
      setLoginStats(null);
    } finally {
      setIsLoadingLoginStats(false);
    }
  };

  // Fetch custom orders for this user (from custom_orders table)
  const fetchCustomOrders = async () => {
    try {
      setIsLoadingCustomOrders(true);
      setCustomOrdersError('');
      const token = localStorage.getItem('token');
      if (!token) {
        setCustomOrders([]);
        return;
      }

      const res = await fetch(`${API_BASE_URL}/custom-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to load custom orders');
      }

      const data = await res.json();
      // data is already filtered to this user by backend (non-admin)
      setCustomOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching custom orders:', error);
      setCustomOrdersError(error.message || 'Failed to load custom orders');
      setCustomOrders([]);
    } finally {
      setIsLoadingCustomOrders(false);
    }
  };

  const unpaidCustomOrders = customOrders.filter(isCustomOrderPaymentDue);

  const handleCustomOrderPaid = (updatedOrder) => {
    const normalized = {
      ...updatedOrder,
      payment_status: 'paid',
      status:
        updatedOrder.status === 'awaiting_payment' || !updatedOrder.status
          ? 'in_progress'
          : updatedOrder.status,
    };
    setCustomOrders((prev) =>
      prev.map((o) => (o.id === normalized.id ? { ...o, ...normalized } : o))
    );
    setActiveTab('custom-orders');
    setRecentlyPaidOrderId(normalized.id);
    fetchCustomOrders();
    window.dispatchEvent(new CustomEvent('guze:custom-order-paid', { detail: normalized }));
    toast.success('Payment successful! Receipt sent to your email. Design is now in progress.');
  };

  const getCustomOrderStatusBadgeColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'reviewing':
        return 'bg-blue-100 text-blue-800';
      case 'awaiting_payment':
        return 'bg-orange-100 text-orange-800';
      case 'in_progress':
        return 'bg-purple-100 text-purple-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    try {
      // basic validation
      const required = ['first_name','last_name','email','phone','street_address','country','province','zip_code','city'];
      for (const key of required) {
        if (!newAddress[key] || String(newAddress[key]).trim() === '') {
          toast.error('Please fill all required fields');
          return;
        }
      }
      setIsAddingAddress(true);
      const res = await createAddress(newAddress);
      toast.success('Address added');
      setNewAddress({
        first_name: '', last_name: '', email: '', phone: '', street_address: '', street_address2: '', country: '', province: '', zip_code: '', city: ''
      });
      setAddresses(prev => [res.address, ...prev]);
    } catch (e) {
      console.error('Create address error:', e);
      toast.error(e.message || 'Failed to add address');
    } finally {
      setIsAddingAddress(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await removeAddress(id);
      setAddresses(prev => prev.filter(a => a.id !== id));
      toast.success('Address deleted');
    } catch (e) {
      toast.error(e.message || 'Failed to delete address');
    }
  };

  const handleProfilePictureChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Profile picture must be less than 5MB');
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file');
        return;
      }

      setProfilePicture(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicturePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    try {
      const updateData = {
        id: (userData || user)?.id,
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        profilePicture: profilePicture
      };

      const response = await updateUserProfile(updateData);
      
      // Update local user data
      setUserData(response.user);
      updateUser(response.user);
      
      // Clear profile picture state
      setProfilePicture(null);
      
      // Exit edit mode
      setIsEditing(false);
      
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error(error.message || 'Failed to update profile');
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'DELETE') {
      toast.error('Please type DELETE to confirm account deletion');
      return;
    }

    try {
      setIsDeleting(true);
      
      // Call the delete account API
      await deleteAccount();
      
      // Clear local storage and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Logout and redirect
      logout();
      
      toast.success('Account deleted successfully');
      setShowDeleteModal(false);
    } catch (error) {
      console.error('Error deleting account:', error);
      toast.error(error.message || 'Failed to delete account');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    // Validate passwords
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    
    if (passwordForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long');
      return;
    }
    
    try {
      const response = await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      
      toast.success('Password changed successfully!');
      setShowChangePassword(false);
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setShowPassword({
        current: false,
        new: false,
        confirm: false
      });
    } catch (error) {
      toast.error(error.message || 'Failed to change password');
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const goToPayment = (item) => {
    const additionalImages = item.images && item.images.length > 0 ? item.images : [null];
    const productDetails = {
      id: item.id,
      name: item.name,
      price: String(item.price ?? ''),
      description: item.description || '',
      details: { material: item.material || '', size: item.size || '' },
      images: { mainImage: additionalImages[0], additionalImages },
      currentImageIndex: 0
    };
    navigate('/payment', { state: { productDetails } });
  };


  // Loading state removed — profile renders immediately from auth user / cached data

  // Error state (only when we have nothing to show)
  if (error && !userData && !user) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-28 sm:pb-24 md:pb-28 xl:pb-8 px-3 sm:px-4 md:px-6">
        <div className="max-w-[1440px] mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <button 
                onClick={fetchUserData}
                className="bg-[#FFA500] text-white px-4 py-2 rounded-lg hover:bg-[#ffc133]"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If no user data, show error
  if (!userData && !user) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-28 sm:pb-24 md:pb-28 xl:pb-8 px-3 sm:px-4 md:px-6">
        <div className="max-w-[1440px] mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <div className="text-center">
              <p className="text-gray-600">No user data available</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const profileUser = userData || user;

  // Calculate pagination for cart items
  const totalPages = Math.ceil(cartItems.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentCartItems = cartItems.slice(startIndex, endIndex);

  // Calculate pagination for wishlist items
  const totalWishlistPages = Math.ceil(wishlistItems.length / WISHLIST_PER_PAGE);
  const startIndexWishlist = (wishlistPage - 1) * WISHLIST_PER_PAGE;
  const endIndexWishlist = startIndexWishlist + WISHLIST_PER_PAGE;
  const currentWishlistItems = wishlistItems.slice(startIndexWishlist, endIndexWishlist);

  // Calculate pagination for reviews (placeholder data - no backend yet)
  const reviews = myRatedProducts;
  const totalReviewPages = Math.ceil(reviews.length / REVIEWS_PER_PAGE);
  const startIndexReviews = (reviewsPage - 1) * REVIEWS_PER_PAGE;
  const endIndexReviews = startIndexReviews + REVIEWS_PER_PAGE;
  const currentReviews = reviews.slice(startIndexReviews, endIndexReviews);

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-28 sm:pb-24 md:pb-28 xl:pb-8 px-3 sm:px-4 md:px-6">
      <div className="max-w-[1440px] mx-auto">
        {/* Profile Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 w-full">
            <div className="col-span-1 sm:col-span-2 flex justify-center sm:justify-start">
              <div className="relative">
                <img
                  src={profilePicturePreview || (profileUser.profile_image ? `${BACKEND_ORIGIN}/profileImage/${profileUser.profile_image}` : Profile)}
                  alt="Profile"
                  className="w-20 h-20 rounded-full border-2 border-gray-200 object-cover"
                />
                {isEditing && (
                  <label className="absolute bottom-0 right-0 w-8 h-8 bg-[#FFA500] rounded-full flex items-center justify-center cursor-pointer hover:bg-[#FF8C00] transition-colors">
                    <FaCamera className="w-4 h-4 text-white" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
            <div className="col-span-1 sm:col-span-6 text-center sm:text-left">
              {isEditing ? (
                <form
                  onSubmit={handleEditSubmit}
                  className="space-y-4 p-4 sm:p-0 bg-white sm:bg-transparent rounded-2xl shadow-sm sm:shadow-none border border-gray-100 sm:border-none"
                >
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                    className="text-base sm:text-2xl font-bold text-gray-900 bg-gray-100/80 sm:bg-transparent border border-gray-200 sm:border-b sm:border-gray-300 rounded-lg sm:rounded-none px-3 py-2 focus:border-[#FFA500] focus:bg-white outline-none transition-all"
                    placeholder="Enter name"
                  />
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                    className="text-base sm:text-2xl font-bold text-gray-900 bg-gray-100/80 sm:bg-transparent border border-gray-200 sm:border-b sm:border-gray-300 rounded-lg sm:rounded-none px-3 py-2 focus:border-[#FFA500] focus:bg-white outline-none transition-all"
                    placeholder="Enter email"
                  />
                  <PhoneInput
                    name="phone"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    placeholder="Enter phone"
                    variant="default"
                    className="rounded-lg border-gray-200"
                    inputClassName="text-base sm:text-lg font-bold py-2"
                    selectClassName="py-2 text-sm"
                  />
                  <div className="flex flex-col sm:flex-row gap-3 mt-4 items-center sm:items-start justify-center sm:justify-start">
                    <button
                        type="submit"
                        className="w-full sm:w-auto bg-green-500 text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-green-600 transition-colors flex items-center justify-center gap-2 shadow-sm"
                      >
                        <FaSave className="inline" />
                        Save
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                          setIsEditing(false);
                          setEditForm({
                            name: profileUser.name || '',
                            email: profileUser.email || '',
                            phone: profileUser.phone || ''
                          });
                          setProfilePicture(null);
                          setProfilePicturePreview(profileUser.profile_image ? `${BACKEND_ORIGIN}/profileImage/${profileUser.profile_image}` : null);
                        }}
                        className="w-full sm:w-auto bg-gray-500 text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-gray-600 transition-colors flex items-center justify-center gap-2 shadow-sm"
                      >
                        <FaTimes className="inline" />
                        Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{profileUser.name || 'User'}</h1>
                  <p className="text-gray-600 text-sm sm:text-base">{profileUser.email}</p>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Member since {profileUser.created_at ? new Date(profileUser.created_at).toLocaleDateString() : 'Unknown'}
                  </p>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="mt-2 w-full sm:w-auto max-w-xs sm:max-w-none px-4 py-2 sm:px-0 sm:py-0
                      flex items-center justify-center sm:justify-start gap-2 text-sm font-semibold
                      text-[#FFA500] hover:text-[#FF8C00] border border-[#FFA500]/60 rounded-lg sm:border-none"
                  >
                    <FaEdit />
                    Edit Profile
                  </button>
                </>
              )}
            </div>
            {/* Logout Button */}
            <div className="col-span-1 sm:col-span-4 flex items-start justify-center sm:justify-end">
                  <button
                    onClick={handleLogout}
                    className="w-full mt-4 sm:w-auto max-w-xs sm:max-w-none py-2 sm:py-2.5 px-4 sm:px-6 
                      flex items-center justify-center gap-2
                      transition-all duration-150 text-white text-base sm:text-lg font-semibold
                      bg-[#FFA500] rounded-lg shadow-md
                      hover:bg-[#ffc133] hover:text-[#2c2c6c]
                      focus:outline-none focus:ring-2 focus:ring-[#FFA500]/50
                      active:scale-95"
                  >
                    <FaSignOutAlt className="text-lg" />
                    <span>Logout</span>
                  </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="relative">
            {/* Scrollable Container */}
            <div className="overflow-x-auto scrollbar-hide">
              <div className="flex border-b min-w-max">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`px-6 py-3 text-sm font-medium flex items-center whitespace-nowrap ${
                    activeTab === 'overview'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600'
                  }`}
                >
                    < FaMobileAlt className="mr-2" />
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab('orders')}
                  className={`px-6 py-3 text-sm font-medium flex items-center whitespace-nowrap ${
                    activeTab === 'orders'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600'
                  }`}
                >
                  <FaCreditCard className="mr-2" />
                  Orders
                </button>
                <button
                  onClick={() => setActiveTab('custom-orders')}
                  className={`px-6 py-3 text-sm font-medium flex items-center whitespace-nowrap ${
                    activeTab === 'custom-orders'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600'
                  }`}
                >
                  <FaClipboardList className="mr-2" />
                  Custom Orders
                  {unpaidCustomOrders.length > 0 && (
                    <span className="ml-2 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-[#FFA500] text-white text-xs font-bold">
                      {unpaidCustomOrders.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('addresses')}
                  className={`px-6 py-3 text-sm font-medium flex items-center whitespace-nowrap${
                    activeTab === 'addresses'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600'
                  }`}
                >
                  <FaMapMarkerAlt className="mr-2" />
                  Addresses
                </button>
                <button
                  onClick={() => setActiveTab('security')}
                  className={`px-6 py-3 text-sm font-medium flex items-center whitespace-nowrap ${
                    activeTab === 'security'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600'
                  }`}
                >
                  <FaLock className="mr-2" />
                  Security
                </button>
                
                <button
                  onClick={() => setActiveTab('login-history')}
                  className={`px-6 py-3 text-sm font-medium flex items-center whitespace-nowrap ${
                    activeTab === 'login-history'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600'
                  }`}
                >
                  <FaHistory className="mr-2" />
                  Login History
                </button>

                <button
                  onClick={() => setActiveTab('returns')}
                  className={`px-6 py-3 text-sm font-medium flex items-center whitespace-nowrap ${
                    activeTab === 'returns'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600'
                  }`}
                >
                  <FaHistory className="mr-2" />
                  Returns
                </button>

              </div>
            </div>

            {/* Optional: Gradient Shadows to indicate scrollable content */}
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-white to-transparent pointer-events-none md:hidden"></div>
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent pointer-events-none md:hidden"></div>
          </div>
        </div>

        {unpaidCustomOrders.length > 0 && (
          <div className="mb-4 rounded-xl border border-orange-300 bg-gradient-to-r from-[#FEF7DD] to-orange-50 p-4 sm:p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="font-semibold text-[#333B8A]">
                  {unpaidCustomOrders.length === 1
                    ? 'Your custom order quote is ready to pay'
                    : `${unpaidCustomOrders.length} custom order quotes awaiting payment`}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Pay now to start your design. Mobile Money and Card accepted.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('custom-orders');
                    setPayModalOrder(unpaidCustomOrders[0]);
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#FFA500] text-white text-sm font-semibold hover:bg-[#e69500]"
                >
                  Pay {formatCustomOrderAmount(unpaidCustomOrders[0])}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('custom-orders')}
                  className="px-5 py-2.5 rounded-full border border-[#333B8A] text-[#333B8A] text-sm font-medium hover:bg-[#333B8A]/5"
                >
                  View custom orders
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content Sections */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          {activeTab === 'overview' && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Account Overview</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <button 
                    onClick={() => setIsOrdersOpen(!isOrdersOpen)}
                    className="w-full flex items-center justify-between hover:bg-gray-100 
                      p-2 rounded-lg transition-colors duration-200"
                  >
                    <div className="flex items-center">
                      <FaCreditCard className="text-green-500 text-xl" />
                      <span className="ml-2 text-gray-600">Orders</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold">{orders.length}</p>
                      {isOrdersOpen ? (
                        <FaChevronUp className="text-gray-500" />
                      ) : (
                        <FaChevronDown className="text-gray-500" />
                      )}
                    </div>
                  </button>

                  {/* Orders Dropdown */}
                  {isOrdersOpen && (
                    <div className="mt-4 border-t pt-4">
                      {isLoadingOrders ? (
                        <div className="text-center py-4">
                          <BlueSmokeLoader size={56} text="Loading orders..." />
                        </div>
                      ) : orders.length > 0 ? (
                        <>
                      {/* Orders List */}
                      <div className="space-y-3">
                        {orders.slice(0, 3).map((order) => (
                          <div 
                            key={order.id}
                            className="bg-white p-3 rounded-lg shadow-sm hover:shadow-md 
                              transition-shadow duration-200 cursor-pointer"
                            onClick={() => navigate(`/orders/${order.id}`)}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-600">
                                  Order #{order.orderNumber}
                                </span>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium
                                  ${order.status === 'paid' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-yellow-100 text-yellow-800'}`}
                                >
                                  {order.status.toUpperCase()}
                                </span>
                              </div>
                              <span className="text-sm text-gray-500">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-gray-600">
                                  {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
                                </span>
                              </div>
                              <PriceDisplay price={(order.total || 0).toLocaleString()} />
                            </div>
                            <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                              <OrderProgress
                                type="store"
                                paymentStatus={order.status}
                                orderStatus={order.orderStatus}
                                compact
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* View All Orders Button */}
                      {orders.length > 3 && (
                        <div className="mt-4 pt-4 border-t text-center">
                          <button
                            onClick={() => setActiveTab('orders')}
                            className="text-green-600 hover:text-green-700 text-sm font-medium
                              transition-colors duration-200"
                          >
                            View All Orders ({orders.length})
                          </button>
                        </div>
                      )}
                        </>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <FaCreditCard className="text-4xl mx-auto mb-2 text-gray-300" />
                          <p>No orders yet</p>
                          <p className="text-sm">Your orders will appear here</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <button 
                    onClick={() => setIsOrdersOpen(!isOrdersOpen)}
                    className="w-full flex items-center justify-between hover:bg-gray-100 
                      p-2 rounded-lg transition-colors duration-200"
                  >
                    <div className="flex items-center">
                      <FaBox className="text-blue-500 text-xl" />
                      <span className="ml-2 text-gray-600">Cart</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold">{cartItems.length}</p>
                      {isOrdersOpen ? (
                        <FaChevronUp className="text-gray-500" />
                      ) : (
                        <FaChevronDown className="text-gray-500" />
                      )}
                    </div>
                  </button>

                  {/* Cart Dropdown */}
                  {isOrdersOpen && (
                    <div className="mt-4 border-t pt-4">
                      {isLoadingCart ? (
                        <div className="text-center py-4">
                          <BlueSmokeLoader size={56} text="Loading cart..." />
                        </div>
                      ) : cartItems.length > 0 ? (
                        <>
                      {/* Cart Items List */}
                      <div className="space-y-3">
                        {currentCartItems?.map((item) => (
                          <div 
                            key={item.id}
                            className="bg-white p-3 rounded-lg shadow-sm hover:shadow-md 
                              transition-shadow duration-200 cursor-pointer"
                            onClick={() => goToPayment(item)}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                {item.image ? (
                                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                                    <FaBox className="text-lg" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-gray-800 truncate">
                                  {item.name}
                                </h4>
                                <p className="text-sm text-gray-500">
                                  Quantity: {item.quantity}
                                </p>
                                <PriceDisplay price={item.price} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Pagination - Show only if more than ITEMS_PER_PAGE items */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50
                              disabled:cursor-not-allowed transition-colors duration-200"
                          >
                            <FaChevronLeft className="text-gray-600" />
                          </button>
                          
                          <div className="flex items-center gap-1">
                            {[...Array(totalPages)].map((_, index) => (
                              <button
                                key={index}
                                onClick={() => setCurrentPage(index + 1)}
                                className={`w-8 h-8 rounded-full flex items-center justify-center
                                  transition-colors duration-200
                                  ${currentPage === index + 1 
                                    ? 'bg-blue-500 text-white' 
                                    : 'hover:bg-gray-100 text-gray-600'}`}
                              >
                                {index + 1}
                              </button>
                            ))}
                          </div>

                          <button
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50
                              disabled:cursor-not-allowed transition-colors duration-200"
                          >
                            <FaChevronRight className="text-gray-600" />
                          </button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <FaBox className="text-4xl mx-auto mb-2 text-gray-300" />
                          <p>No cart items yet</p>
                          <p className="text-sm">Start shopping to see your cart here</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <button 
                    onClick={() => setIsWishlistOpen(!isWishlistOpen)}
                    className="w-full flex items-center justify-between hover:bg-gray-100 
                      p-2 rounded-lg transition-colors duration-200"
                  >
                  <div className="flex items-center">
                    <FaHeart className="text-red-500 text-xl" />
                    <span className="ml-2 text-gray-600">Wishlist</span>
                  </div>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold">{wishlistItems.length}</p>
                      {isWishlistOpen ? (
                        <FaChevronUp className="text-gray-500" />
                      ) : (
                        <FaChevronDown className="text-gray-500" />
                      )}
                    </div>
                  </button>

                  {/* Wishlist Dropdown */}
                  {isWishlistOpen && (
                    <div className="mt-4 border-t pt-4">
                      {isLoadingWishlist ? (
                        <div className="text-center py-4">
                          <BlueSmokeLoader size={56} text="Loading wishlist..." />
                        </div>
                      ) : wishlistItems.length > 0 ? (
                        <>
                      {/* Wishlist Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {currentWishlistItems?.map((item) => (
                          <div 
                            key={item.id}
                            className="bg-white rounded-lg shadow-sm hover:shadow-md 
                              transition-all duration-200 overflow-hidden group cursor-pointer"
                            onClick={() => goToPayment(item)}
                          >
                            {/* Image Container */}
                            <div className="relative aspect-square">
                              {item.image ? (
                                <img 
                                  src={item.image} 
                                  alt={item.name}
                                  className="w-full h-full object-cover group-hover:scale-105
                                    transition-transform duration-200"
                                />
                              ) : (
                                <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                                  <FaHeart className="text-gray-300 text-2xl" />
                                </div>
                              )}
                              <button 
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  try {
                                    const token = localStorage.getItem('token');
                                    if (!token) return;
                                    
                                    const response = await fetch(`${API_BASE_URL}/wishlist/${item.id}`, {
                                      method: 'DELETE',
                                      headers: { 'Authorization': `Bearer ${token}` }
                                    });
                                    
                                    if (response.ok) {
                                      setWishlistItems(prev => prev.filter(i => i.id !== item.id));
                                      window.dispatchEvent(new Event('wishlist:updated'));
                                      toast.success('Removed from wishlist');
                                    }
                                  } catch (error) {
                                    console.error('Error removing from wishlist:', error);
                                  }
                                }}
                                className="absolute top-2 right-2 p-2 bg-white/90 rounded-full
                                  opacity-0 group-hover:opacity-100 transition-opacity duration-200
                                  hover:bg-red-50"
                              >
                                <FaTrash className="text-red-500 text-sm" />
                              </button>
                            </div>

                            {/* Item Details */}
                            <div className="p-3">
                              <h4 className="font-medium text-gray-800 truncate">
                                {item.name}
                              </h4>
                              <p className="text-sm text-gray-500 mt-1 truncate">
                                {item.category}
                              </p>
                              <div className="flex justify-between items-center mt-2">
                                <PriceDisplay price={item.price} />
                                <button 
                                  className="p-2 rounded-full bg-blue-500 text-white
                                    hover:bg-blue-600 transition-all duration-200
                                    transform hover:scale-105 active:scale-95
                                    shadow-sm hover:shadow-md
                                    group relative"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    try {
                                      const token = localStorage.getItem('token');
                                      if (!token) return;
                                      
                                      const response = await fetch(`${API_BASE_URL}/cart`, {
                                        method: 'POST',
                                        headers: { 
                                          'Authorization': `Bearer ${token}`,
                                          'Content-Type': 'application/json'
                                        },
                                        body: JSON.stringify({ productId: item.id, quantity: 1 })
                                      });
                                      
                                      if (response.ok) {
                                        window.dispatchEvent(new Event('cart:updated'));
                                        toast.success('Added to cart');
                                      }
                                    } catch (error) {
                                      console.error('Error adding to cart:', error);
                                    }
                                  }}
                                  title="Add to Cart"
                                >
                                  <div className="relative">
                                    <FaCartPlus className="text-lg transform 
                                      group-hover:opacity-0 group-hover:scale-90
                                      transition-all duration-200" 
                                    />
                                    <FaShoppingCart className="text-lg absolute top-0 left-0
                                      opacity-0 scale-75
                                      group-hover:opacity-100 group-hover:scale-100
                                      transition-all duration-200" 
                                    />
                                  </div>
                                  
                                  {/* Optional: Add a tooltip */}
                                  <span className="absolute -top-8 left-1/2 -translate-x-1/2
                                    bg-gray-800 text-white text-xs py-1 px-2 rounded
                                    opacity-0 group-hover:opacity-100
                                    transition-opacity duration-200
                                    whitespace-nowrap pointer-events-none">
                                    Add to Cart
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Pagination - Show only if more than WISHLIST_PER_PAGE items */}
                      {totalWishlistPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-6 pt-4 border-t">
                          <button
                            onClick={() => setWishlistPage(prev => Math.max(prev - 1, 1))}
                            disabled={wishlistPage === 1}
                            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50
                              disabled:cursor-not-allowed transition-colors duration-200"
                          >
                            <FaChevronLeft className="text-gray-600" />
                          </button>
                          
                          <div className="flex items-center gap-1">
                            {[...Array(totalWishlistPages)].map((_, index) => (
                              <button
                                key={index}
                                onClick={() => setWishlistPage(index + 1)}
                                className={`w-8 h-8 rounded-full flex items-center justify-center
                                  transition-colors duration-200
                                  ${wishlistPage === index + 1 
                                    ? 'bg-red-500 text-white' 
                                    : 'hover:bg-gray-100 text-gray-600'}`}
                              >
                                {index + 1}
                              </button>
                            ))}
                          </div>

                          <button
                            onClick={() => setWishlistPage(prev => Math.min(prev + 1, totalWishlistPages))}
                            disabled={wishlistPage === totalWishlistPages}
                            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50
                              disabled:cursor-not-allowed transition-colors duration-200"
                          >
                            <FaChevronRight className="text-gray-600" />
                          </button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <FaHeart className="text-4xl mx-auto mb-2 text-gray-300" />
                          <p>No wishlist items</p>
                          <p className="text-sm">Add items to your wishlist to see them here</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <button 
                    onClick={() => setIsReviewsOpen(!isReviewsOpen)}
                    className="w-full flex items-center justify-between hover:bg-gray-100 
                      p-2 rounded-lg transition-colors duration-200"
                  >
                  <div className="flex items-center">
                    <FaUser className="text-green-500 text-xl" />
                    <span className="ml-2 text-gray-600">Reviews</span>
                  </div>
                    <div className="flex items-center gap-2">
                      <p className="text-2xl font-bold">{reviews.length}</p>
                      {isReviewsOpen ? (
                        <FaChevronUp className="text-gray-500" />
                      ) : (
                        <FaChevronDown className="text-gray-500" />
                      )}
                    </div>
                  </button>

                  {/* Reviews Dropdown */}
                  {isReviewsOpen && (
                    <div className="mt-4 border-t pt-4">
                      {isLoadingMyRatings ? (
                        <div className="text-center py-8 text-gray-500">Loading your ratings...</div>
                      ) : reviews.length > 0 ? (
                        <>
                      {/* Reviews List */}
                      <div className="space-y-4">
                        {currentReviews?.map((review) => (
                          <div 
                            key={review.id}
                            className="bg-white rounded-lg p-4 shadow-sm hover:shadow-md 
                              transition-all duration-200"
                          >
                            {/* Review Header */}
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex items-center">
                                <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                                  {review.image ? (
                                    <img 
                                      src={review.image} 
                                      alt={review.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <FaBox className="text-gray-300" />
                                  )}
                                </div>
                                <div className="ml-3">
                                  <h4 className="font-medium text-gray-800">
                                    {review.name}
                                  </h4>
                                  <p className="text-sm text-gray-500">
                                    Rated on {new Date(review.updated_at).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, index) => (
                                  <FaStar 
                                    key={index}
                                    className={`${
                                      index < review.rating 
                                        ? 'text-yellow-400' 
                                        : 'text-gray-300'
                                    } text-sm`}
                                  />
                                ))}
                              </div>
                            </div>

                            {/* Review Content */}
                            <div className="space-y-2">
                              {review.comment ? (
                                <p className="text-sm text-gray-700 leading-relaxed">“{review.comment}”</p>
                              ) : (
                                <p className="text-sm text-gray-400 italic">Stars only — no written review</p>
                              )}
                            </div>

                            {/* Review Footer */}
                            <div className="flex items-center justify-between mt-4 pt-3 border-t">
                              <div className="flex items-center gap-2">
                                <button className="text-sm text-gray-500 hover:text-blue-500 
                                  transition-colors duration-200">
                                  Edit
                                </button>
                                <button className="text-sm text-gray-500 hover:text-red-500 
                                  transition-colors duration-200">
                                  Delete
                                </button>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium
                                ${review.verified 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-gray-100 text-gray-800'}`}
                              >
                                {review.verified ? 'Verified Purchase' : 'Unverified'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Pagination */}
                      {totalReviewPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-6 pt-4 border-t">
                          <button
                            onClick={() => setReviewsPage(prev => Math.max(prev - 1, 1))}
                            disabled={reviewsPage === 1}
                            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50
                              disabled:cursor-not-allowed transition-colors duration-200"
                          >
                            <FaChevronLeft className="text-gray-600" />
                          </button>
                          
                          <div className="flex items-center gap-1">
                            {[...Array(totalReviewPages)].map((_, index) => (
                              <button
                                key={index}
                                onClick={() => setReviewsPage(index + 1)}
                                className={`w-8 h-8 rounded-full flex items-center justify-center
                                  transition-colors duration-200
                                  ${reviewsPage === index + 1 
                                    ? 'bg-green-500 text-white' 
                                    : 'hover:bg-gray-100 text-gray-600'}`}
                              >
                                {index + 1}
                              </button>
                            ))}
                          </div>

                          <button
                            onClick={() => setReviewsPage(prev => Math.min(prev + 1, totalReviewPages))}
                            disabled={reviewsPage === totalReviewPages}
                            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50
                              disabled:cursor-not-allowed transition-colors duration-200"
                          >
                            <FaChevronRight className="text-gray-600" />
                          </button>
                        </div>
                      )}
                        </>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <FaUser className="text-4xl mx-auto mb-2 text-gray-300" />
                          <p>No ratings yet</p>
                          <p className="text-sm">Your rated products will appear here</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Order History</h2>
              {isLoadingOrders ? (
                <div className="text-center py-12">
                  <BlueSmokeLoader size={80} text="Loading orders..." />
                </div>
              ) : orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="bg-white border rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
                      {/* Order Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-gray-800">
                            Order #{order.orderNumber}
                          </h3>
                          <div className="flex gap-2">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium
                              ${order.status === 'paid' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-yellow-100 text-yellow-800'}`}
                            >
                              {order.status.toUpperCase()}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium
                              ${order.orderStatus === 'completed' 
                                ? 'bg-blue-100 text-blue-800' 
                                : order.orderStatus === 'processing' 
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-gray-100 text-gray-800'}`}
                            >
                              {order.orderStatus.toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-500">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </p>
                          <PriceDisplay price={(order.total || 0).toLocaleString()} />
                        </div>
                      </div>

                      <OrderProgress
                        type="store"
                        paymentStatus={order.status}
                        orderStatus={order.orderStatus}
                        className="mb-4"
                      />

                      {/* Order Items */}
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Items ({order.items?.length || 0})</h4>
                        <div className="space-y-2">
                          {(order.items || []).slice(0, 3).map((item, index) => (
                            <div key={index} className="flex items-center gap-3 text-sm">
                              <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center">
                                <FaBox className="text-gray-400 text-xs" />
                              </div>
                              <div className="flex-1">
                                <span className="text-gray-800">{item.product_name || 'Product'}</span>
                                <span className="text-gray-500 ml-2">x{item.quantity || 0}</span>
                                {(item.material || item.size) && (
                                  <div className="text-xs text-gray-500 mt-1">
                                    {item.material && <span>Material: {item.material}</span>}
                                    {item.material && item.size && <span> • </span>}
                                    {item.size && <span>Size: {item.size}</span>}
                            </div>
                          )}
                        </div>
                              <div className="text-right">
                                <PriceDisplay price={((item.unit_price || item.price || 0) * (item.quantity || 0)).toLocaleString()} />
                                <div className="text-xs text-gray-500 mt-1">
                                  <PriceDisplay price={(item.unit_price || item.price || 0).toLocaleString()} />
                                  <span className="ml-1">each</span>
                                </div>
                              </div>
                            </div>
                          ))}
                          {(order.items?.length || 0) > 3 && (
                            <p className="text-sm text-gray-500 ml-11">
                              +{(order.items?.length || 0) - 3} more items
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Order Summary */}
                      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">Subtotal:</span>
                          <PriceDisplay price={(order.subtotal || 0).toLocaleString()} />
                        </div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">Shipping:</span>
                          {order.shipping > 0 ? (
                            <PriceDisplay price={order.shipping.toLocaleString()} />
                          ) : (
                            <span className="text-gray-800">Free</span>
                          )}
                        </div>
                        <div className="flex justify-between text-sm font-semibold pt-2 border-t">
                          <span className="text-gray-800">Total:</span>
                          <PriceDisplay price={(order.total || 0).toLocaleString()} />
                        </div>
                      </div>

                      {/* Order Footer */}
                      <div className="flex items-center justify-between pt-4 border-t">
                        <div className="text-sm text-gray-600">
                          <p>Customer: {order.customerInfo?.firstName || ''} {order.customerInfo?.lastName || ''}</p>
                          <p>Email: {order.customerInfo?.email || ''}</p>
                          <p>Payment: {order.paymentMethod || 'Unknown'}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => navigate(`/orders/${order.id}`)}
                            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 
                              transition-colors duration-200 text-sm"
                          >
                            View Details
                          </button>
                         
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <FaCreditCard className="text-6xl mx-auto mb-4 text-gray-300" />
                  <h3 className="text-xl font-semibold mb-2">No Orders Yet</h3>
                  <p className="text-gray-400">Your order history will appear here</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'returns' && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Returns</h2>
              <ReturnSection />
            </div>
          )}

          {activeTab === 'custom-orders' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">My Custom Orders</h2>
                <button
                  onClick={fetchCustomOrders}
                  className="px-3 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Refresh
                </button>
              </div>

              {recentlyPaidOrderId && (
                <div className="mb-4 rounded-xl border border-green-300 bg-green-50 p-4 sm:p-5">
                  <p className="font-semibold text-green-800">
                    Payment successful for custom order #{recentlyPaidOrderId}
                  </p>
                  <p className="text-sm text-green-700 mt-1">
                    PDF receipt sent to your email. Status moved to <strong>In Progress</strong> — our design team is working on your order.
                  </p>
                </div>
              )}

              {customOrdersError && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {customOrdersError}
                </div>
              )}

              {isLoadingCustomOrders ? (
                <div className="py-10 flex flex-col items-center justify-center">
                  <BlueSmokeLoader size={72} text="Loading your custom orders..." />
                </div>
              ) : customOrders.length === 0 ? (
                <div className="py-10 text-center text-gray-500">
                  <FaBox className="text-4xl mx-auto mb-3 text-gray-300" />
                  <p className="text-base font-medium">No custom orders yet</p>
                  <p className="text-sm mt-1">
                    When you create a custom order, you’ll see its status and details here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Desktop/Table view */}
                  <div className="hidden md:block">
                    <div className="overflow-x-auto border border-gray-200 rounded-lg">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Order
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Progress
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Status
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Quote / Payment
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Email
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Phone
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Images
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Created
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 bg-white">
                          {customOrders.map((order) => {
                            const images = Array.isArray(order.images)
                              ? order.images
                              : (() => {
                                  try {
                                    const parsed = JSON.parse(order.images || '[]');
                                    return Array.isArray(parsed) ? parsed : [];
                                  } catch {
                                    return [];
                                  }
                                })();

                            return (
                              <tr key={order.id} className="hover:bg-gray-50">
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-gray-900">
                                    #{order.id}
                                  </div>
                                  {order.idea && (
                                    <div className="text-xs text-gray-500 mt-1 line-clamp-2">
                                      {order.idea}
                                    </div>
                                  )}
                                  <div className="text-xs text-[#333B8A] mt-1 font-medium">
                                    {order.shoe_option === 'own'
                                      ? 'Own shoes'
                                      : 'GUZE shoes'}
                                  </div>
                                </td>
                                <td className="px-4 py-3 min-w-[180px]">
                                  <OrderProgress
                                    type="custom"
                                    status={getCustomOrderDisplayStatus(order)}
                                    paymentStatus={order.payment_status}
                                    compact
                                  />
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getCustomOrderStatusBadgeColor(
                                      getCustomOrderDisplayStatus(order)
                                    )}`}
                                  >
                                    {String(getCustomOrderDisplayStatus(order) || '')
                                      .replace(/_/g, ' ')
                                      .toUpperCase()}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  {Number(order.quoted_price) > 0 ? (
                                    <div className="space-y-1">
                                      <p className="font-semibold text-[#333B8A]">{formatCustomOrderAmount(order)}</p>
                                      {order.payment_status === 'paid' ? (
                                        <div className="flex flex-col gap-1">
                                          <span className="text-xs text-green-700 font-semibold">Payment successful</span>
                                          <span className="text-xs text-green-600">Receipt emailed (PDF attached)</span>
                                          {order.paid_at && (
                                            <span className="text-xs text-gray-500">
                                              {new Date(order.paid_at).toLocaleDateString()}
                                            </span>
                                          )}
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              try {
                                                await downloadCustomOrderReceipt(order.id);
                                                toast.success('Receipt downloaded');
                                              } catch (e) {
                                                toast.error(e.message);
                                              }
                                            }}
                                            className="text-xs font-semibold text-[#333B8A] underline text-left"
                                          >
                                            Download receipt (PDF)
                                          </button>
                                        </div>
                                      ) : isCustomOrderPaymentDue(order) ? (
                                        <button
                                          type="button"
                                          onClick={() => setPayModalOrder(order)}
                                          className="text-xs font-semibold text-white bg-[#FFA500] px-3 py-1 rounded-full hover:bg-[#e69500]"
                                        >
                                          Pay now
                                        </button>
                                      ) : (
                                        <span className="text-xs text-gray-500">Awaiting quote</span>
                                      )}
                                      {order.estimated_completion_date && (
                                        <p className="text-xs text-gray-500">
                                          Est. {new Date(order.estimated_completion_date).toLocaleDateString()}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-500">Not quoted yet</span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-gray-800">
                                  {order.email}
                                </td>
                                <td className="px-4 py-3 text-gray-800">
                                  {order.phone}
                                </td>
                                <td className="px-4 py-3 text-gray-800">
                                  {images.length} image{images.length !== 1 ? 's' : ''}
                                </td>
                                <td className="px-4 py-3 text-gray-800">
                                  {order.created_at
                                    ? new Date(order.created_at).toLocaleString()
                                    : '-'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile card view */}
                  <div className="space-y-3 md:hidden">
                    {customOrders.map((order) => {
                      const images = Array.isArray(order.images)
                        ? order.images
                        : (() => {
                            try {
                              const parsed = JSON.parse(order.images || '[]');
                              return Array.isArray(parsed) ? parsed : [];
                            } catch {
                              return [];
                            }
                          })();

                      return (
                        <div
                          key={order.id}
                          className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <p className="text-sm font-semibold text-gray-900">
                                Custom Order #{order.id}
                              </p>
                              <p className="text-xs text-gray-500">
                                {order.created_at
                                  ? new Date(order.created_at).toLocaleString()
                                  : '-'}
                              </p>
                            </div>
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${getCustomOrderStatusBadgeColor(
                                getCustomOrderDisplayStatus(order)
                              )}`}
                            >
                              {String(getCustomOrderDisplayStatus(order) || '')
                                .replace(/_/g, ' ')
                                .toUpperCase()}
                            </span>
                          </div>
                          <OrderProgress
                            type="custom"
                            status={getCustomOrderDisplayStatus(order)}
                            paymentStatus={order.payment_status}
                            className="mt-3"
                          />
                          {Number(order.quoted_price) > 0 && (
                            <div className="mt-3 rounded-lg bg-[#FEF7DD] border border-[#FFA500]/30 p-3">
                              <p className="text-sm font-semibold text-[#333B8A]">
                                Amount: {formatCustomOrderAmount(order)}
                              </p>
                              {order.payment_status === 'paid' ? (
                                <div className="space-y-2">
                                  <p className="text-xs text-green-700 font-semibold">Payment successful</p>
                                  <p className="text-xs text-green-600">PDF receipt sent to your email</p>
                                  {order.paid_at && (
                                    <p className="text-xs text-gray-500">
                                      Paid on {new Date(order.paid_at).toLocaleString()}
                                    </p>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await downloadCustomOrderReceipt(order.id);
                                        toast.success('Receipt downloaded');
                                      } catch (e) {
                                        toast.error(e.message);
                                      }
                                    }}
                                    className="w-full py-2 rounded-full border border-[#333B8A] text-[#333B8A] text-sm font-semibold"
                                  >
                                    Download receipt (PDF)
                                  </button>
                                </div>
                              ) : isCustomOrderPaymentDue(order) ? (
                                <button
                                  type="button"
                                  onClick={() => setPayModalOrder(order)}
                                  className="mt-2 w-full py-2 rounded-full bg-[#FFA500] text-white text-sm font-semibold"
                                >
                                  Pay now
                                </button>
                              ) : null}
                              {order.estimated_completion_date && (
                                <p className="text-xs text-gray-600 mt-2">
                                  Estimated completion:{' '}
                                  {new Date(order.estimated_completion_date).toLocaleDateString()}
                                </p>
                              )}
                              {order.quote_message && (
                                <p className="text-xs text-gray-600 mt-2 whitespace-pre-wrap">{order.quote_message}</p>
                              )}
                            </div>
                          )}
                          {order.idea && (
                            <p className="mt-2 text-xs text-gray-600 line-clamp-3">
                              {order.idea}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-600">
                            <span>{order.email}</span>
                            <span>•</span>
                            <span>{order.phone}</span>
                            <span>•</span>
                            <span>
                              {order.shoe_option === 'own' ? 'Own shoes' : 'GUZE shoes'}
                            </span>
                            <span>•</span>
                            <span>
                              {images.length} image{images.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Shipping Addresses</h2>

              {/* Add Address Form */}
              <form onSubmit={handleCreateAddress} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg mb-6">
                <input value={newAddress.first_name} onChange={(e)=>setNewAddress({...newAddress, first_name:e.target.value})} className="px-3 py-2 border rounded" placeholder="First name *" />
                <input value={newAddress.last_name} onChange={(e)=>setNewAddress({...newAddress, last_name:e.target.value})} className="px-3 py-2 border rounded" placeholder="Last name *" />
                <input type="email" value={newAddress.email} onChange={(e)=>setNewAddress({...newAddress, email:e.target.value})} className="px-3 py-2 border rounded" placeholder="Email *" />
                <PhoneInput
                  name="phone"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  placeholder="Phone *"
                  variant="default"
                  required
                />
                <input value={newAddress.street_address} onChange={(e)=>setNewAddress({...newAddress, street_address:e.target.value})} className="px-3 py-2 border rounded md:col-span-2" placeholder="Street address *" />
                <input value={newAddress.street_address2} onChange={(e)=>setNewAddress({...newAddress, street_address2:e.target.value})} className="px-3 py-2 border rounded md:col-span-2" placeholder="Street address line 2" />
                <select value={newAddress.country} onChange={(e)=>setNewAddress({...newAddress, country:e.target.value})} className="px-3 py-2 border rounded">
                  <option value="">Select Country</option>
                  {countries.map((country) => (
                    <option key={country.code} value={country.name}>
                      {country.name}
                    </option>
                  ))}
                </select>
                <input value={newAddress.province} onChange={(e)=>setNewAddress({...newAddress, province:e.target.value})} className="px-3 py-2 border rounded" placeholder="Province/State *" />
                <input value={newAddress.city} onChange={(e)=>setNewAddress({...newAddress, city:e.target.value})} className="px-3 py-2 border rounded" placeholder="City *" />
                <input value={newAddress.zip_code} onChange={(e)=>setNewAddress({...newAddress, zip_code:e.target.value})} className="px-3 py-2 border rounded" placeholder="ZIP/Postal Code *" />
                <div className="md:col-span-2 flex justify-end">
                  <button disabled={isAddingAddress} className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600">
                    {isAddingAddress ? 'Adding...' : '+ Add Address'}
                  </button>
                </div>
              </form>

              {/* Address List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {isLoadingAddresses ? (
                  <div className="text-gray-500">Loading addresses...</div>
                ) : addresses.length === 0 ? (
                  <div className="text-gray-500">No addresses yet.</div>
                ) : (
                  addresses.map((address) => (
                    <div key={address.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                        <span className="font-medium">{address.first_name} {address.last_name}</span>
                        <div className="flex gap-2">
                          <button onClick={() => handleDeleteAddress(address.id)} className="text-red-500 text-sm">Delete</button>
                    </div>
                  </div>
                      <p className="text-gray-600">{address.street_address}{address.street_address2 ? `, ${address.street_address2}` : ''}</p>
                      <p className="text-gray-600">{address.city}, {address.province} {address.zip_code}</p>
                      <p className="text-gray-600">{address.country}</p>
                      <p className="text-gray-600 text-sm mt-1">{address.email} • {address.phone}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Security Settings</h2>
                <button 
                  onClick={() => setShowDeleteModal(true)}
                  className="flex items-center px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <FaTrash className="mr-2" />
                  Delete Account
                </button>
              </div>

              {/* Password Section */}
              <div className="bg-white rounded-xl p-6 border border-gray-200">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FaLock className="mr-2 text-gray-600" />
                  Password
                </h3>
                
                {!showChangePassword ? (
                  <>
                <p className="text-gray-600 mb-4">
                      Last changed: {profileUser.last_password_change ? new Date(profileUser.last_password_change).toLocaleDateString() : 'Never'}
                </p>
                    <button 
                      onClick={() => setShowChangePassword(true)}
                      className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                    >
                  Change Password
                    </button>
                  </>
                ) : (
                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword.current ? "text" : "password"}
                          value={passwordForm.currentPassword}
                          onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Enter current password"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility('current')}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword.current ? <FaEyeSlash /> : <FaEye />}
                </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword.new ? "text" : "password"}
                          value={passwordForm.newPassword}
                          onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Enter new password"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility('new')}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword.new ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword.confirm ? "text" : "password"}
                          value={passwordForm.confirmPassword}
                          onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Confirm new password"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility('confirm')}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword.confirm ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="submit"
                        className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        Update Password
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowChangePassword(false);
                          setPasswordForm({
                            currentPassword: '',
                            newPassword: '',
                            confirmPassword: ''
                          });
                          setShowPassword({
                            current: false,
                            new: false,
                            confirm: false
                          });
                        }}
                        className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 2FA Section */}
              <div className="bg-white rounded-xl p-6 border border-gray-200">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FaShieldAlt className="mr-2 text-gray-600" />
                  Two-Factor Authentication
                </h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 mb-2">
                      2FA is currently disabled
                    </p>
                    <p className="text-sm text-gray-500">
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  <button className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600">
                    Enable 2FA
                  </button>
                </div>
              </div>

              {/* Login History */}
              <div className="bg-white rounded-xl p-6 border border-gray-200">
                <h3 className="text-lg font-semibold mb-4 flex items-center">
                  <FaHistory className="mr-2 text-gray-600" />
                  Login History
                </h3>
                <div className="text-center py-8 text-gray-500">
                  <FaHistory className="text-4xl mx-auto mb-2 text-gray-300" />
                  <p>No login history available</p>
                  <p className="text-sm">Login history will appear here</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'login-history' && (
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-semibold mb-4 sm:mb-6 text-[#2c2c6c]">Login History</h2>
              
              {/* Login Statistics */}
              {loginStats && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
                  <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                    <div className="flex items-center">
                      <FaHistory className="text-blue-500 text-lg sm:text-xl mr-3 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm text-gray-600">Total Logins</p>
                        <p className="text-xl sm:text-2xl font-bold text-blue-600">{loginStats.totalLogins}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-green-50 p-3 sm:p-4 rounded-lg">
                    <div className="flex items-center">
                      <FaCalendarAlt className="text-green-500 text-lg sm:text-xl mr-3 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm text-gray-600">This Month</p>
                        <p className="text-xl sm:text-2xl font-bold text-green-600">{loginStats.monthlyLogins}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 p-3 sm:p-4 rounded-lg">
                    <div className="flex items-center">
                      <FaClock className="text-purple-500 text-lg sm:text-xl mr-3 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm text-gray-600">Last Login</p>
                        <p className="text-sm font-semibold text-purple-600">
                          {loginStats.lastLogin 
                            ? new Date(loginStats.lastLogin).toLocaleDateString()
                            : 'Never'
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Login History List */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="p-3 sm:p-4 border-b border-gray-200">
                  <h3 className="text-base sm:text-lg font-semibold text-[#2c2c6c]">Recent Login Activity</h3>
                </div>
                
                {isLoadingLoginHistory ? (
                  <div className="p-8 text-center">
                    <BlueSmokeLoader size={72} text="Loading login history..." />
                  </div>
                ) : loginHistory.length > 0 ? (
                  <div className="divide-y divide-gray-200">
                    {loginHistory.map((login, index) => {
                      const deviceLabel = login.user_agent?.includes('Mobile')
                        ? 'Mobile'
                        : login.user_agent?.includes('Tablet')
                          ? 'Tablet'
                          : login.user_agent
                            ? 'Desktop'
                            : null;
                      const DeviceIcon = deviceLabel === 'Mobile'
                        ? FaMobile
                        : deviceLabel === 'Tablet'
                          ? FaTablet
                          : FaDesktop;

                      return (
                      <div key={login.id || index} className="p-3 sm:p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 ${
                            login.success ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            {login.success ? (
                              <FaCheckCircle className="text-green-500 text-sm sm:text-base" />
                            ) : (
                              <FaTimesCircle className="text-red-500 text-sm sm:text-base" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <p className="font-medium text-gray-900 text-sm sm:text-base leading-snug">
                                {login.success ? 'Successful Login' : 'Failed Login Attempt'}
                              </p>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium shrink-0 ${
                                login.login_method === 'email'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {login.login_method?.toUpperCase() || 'EMAIL'}
                              </span>
                            </div>

                            <div className="mt-2 flex flex-col gap-1.5 text-xs sm:text-sm text-gray-500 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <FaClock className="shrink-0 text-[11px]" />
                                <span className="break-words">
                                  {new Date(login.login_time).toLocaleString()}
                                </span>
                              </div>

                              {login.ip_address && (
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <FaGlobe className="shrink-0 text-[11px]" />
                                  <span className="font-mono break-all">{login.ip_address}</span>
                                </div>
                              )}

                              {deviceLabel && (
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <DeviceIcon className="shrink-0 text-[11px]" />
                                  <span>{deviceLabel}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-500">
                    <FaHistory className="text-4xl mx-auto mb-2 text-gray-300" />
                    <p>No login history available</p>
                    <p className="text-sm">Your login activity will appear here</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-guze-modal bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Delete Account</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to delete your account? This action cannot be undone.
            </p>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type "DELETE" to confirm
              </label>
              <input
                type="text"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Type DELETE"
                required
              />
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmation !== 'DELETE' || isDeleting}
                className="flex-1 bg-red-500 text-white py-2 rounded-lg hover:bg-red-600 disabled:bg-red-300 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isDeleting ? (
                  <>
                    <BlueSmokeLoader size={24} text="" className="mr-2" />
                    Deleting...
                  </>
                ) : (
                  'Delete Account'
                )}
              </button>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmation('');
                }}
                className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <CustomOrderPayModal
        isOpen={Boolean(payModalOrder)}
        onClose={() => setPayModalOrder(null)}
        orderId={payModalOrder?.id}
        initialOrder={payModalOrder}
        onPaid={handleCustomOrderPaid}
        title={payModalOrder ? `Pay custom order #${payModalOrder.id}` : 'Pay custom order quote'}
      />
    </div>
  );
};

export default ProfilePage;