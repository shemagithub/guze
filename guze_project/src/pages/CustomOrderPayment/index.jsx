import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import LoadingScreen from '~components/LoadingScreen';
import { CustomOrderPayPanel } from '~components/CustomOrderPayModal';
import { API_BASE_URL } from '~config/api';
import { apiFetch } from '~utils/apiClient';

const CustomOrderPayment = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login', { state: { from: `/custom-order/pay/${id}` } });
      return;
    }

    (async () => {
      try {
        const { response, data } = await apiFetch(`${API_BASE_URL}/custom-orders/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(data?.error || 'Could not load custom order');
        setOrder(data);
        if (data.status !== 'awaiting_payment' && data.payment_status !== 'paid') {
          toast('This order is not ready for payment yet.', { position: 'bottom-center' });
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load order');
        navigate('/profile', { state: { activeTab: 'custom-orders' } });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, navigate]);

  if (loading) {
    return <LoadingScreen fullScreen text="Loading your quote..." bgClassName="bg-[#FEF7DD]" />;
  }

  return (
    <div className="min-h-screen bg-[#FEF7DD] px-4 py-8 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate('/profile', { state: { activeTab: 'custom-orders' } })}
          className="mb-6 flex h-9 w-9 items-center justify-center rounded-full border border-black bg-white shadow"
          aria-label="Back to profile"
        >
          <FaArrowLeft />
        </button>

        <h1 className="text-2xl font-bold text-[#333B8A] mb-2">Pay custom order #{id}</h1>
        <p className="text-gray-600 mb-6">Complete payment to start production on your custom design.</p>

        <CustomOrderPayPanel
          orderId={Number(id)}
          initialOrder={order}
          onPaid={(updated) => {
            navigate('/profile', {
              state: {
                activeTab: 'custom-orders',
                paidOrderId: updated?.id,
              },
            });
          }}
        />

        <p className="mt-6 text-center text-sm text-gray-500">
          <Link to="/profile" state={{ activeTab: 'custom-orders' }} className="text-[#333B8A] underline">
            Back to Profile → Custom Orders
          </Link>
        </p>
      </div>
    </div>
  );
};

export default CustomOrderPayment;
