// Frontend Integration Example for Newsletter Subscription
// This shows how to integrate the subscription API with the Footer component

// Example 1: Basic subscription function
async function subscribeToNewsletter(email) {
  try {
    const response = await fetch('http://localhost:5000/api/subscriptions/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email })
    });

    const data = await response.json();
    
    if (data.success) {
      if (data.alreadySubscribed) {
        alert('You are already subscribed to our newsletter!');
      } else {
        alert('Successfully subscribed! Please check your email for confirmation.');
      }
    } else {
      alert('Subscription failed: ' + data.message);
    }
  } catch (error) {
    alert('Network error. Please try again later.');
  }
}

// Example 2: Enhanced subscription with loading state
async function subscribeWithLoading(email, setLoading, setMessage) {
  setLoading(true);
  setMessage('');
  
  try {
    const response = await fetch('http://localhost:5000/api/subscriptions/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email })
    });

    const data = await response.json();
    
    if (data.success) {
      if (data.alreadySubscribed) {
        setMessage('You are already subscribed to our newsletter!');
      } else {
        setMessage('Successfully subscribed! Please check your email for confirmation.');
      }
    } else {
      setMessage('Subscription failed: ' + data.message);
    }
  } catch (error) {
    setMessage('Network error. Please try again later.');
  } finally {
    setLoading(false);
  }
}

// Example 3: React component integration
/*
import { useState } from 'react';

const NewsletterSubscription = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email) {
      setMessage('Please enter your email address');
      return;
    }

    await subscribeWithLoading(email, setLoading, setMessage);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
      <input
        type="email"
        placeholder="Enter Your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="flex-1 px-4 py-2.5 rounded-full bg-[#ece2c6] border-2 border-black/30 
          text-black placeholder-black/70 font-medium
          focus:outline-none focus:bg-white/50 focus:border-black transition-all"
        disabled={loading}
      />
      <button
        type="submit"
        disabled={loading}
        className="px-6 py-2.5 rounded-full bg-[#FFA500] text-white 
          font-bold hover:bg-[#333B8A] transition-all duration-300
          shadow-[4px_4px_10px_rgba(0,0,0,0.15)] hover:shadow-[6px_6px_15px_rgba(0,0,0,0.2)]
          disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Subscribing...' : 'Subscribe'}
      </button>
      
      {message && (
        <div className={`mt-2 p-2 rounded text-sm ${
          message.includes('Successfully') || message.includes('already subscribed') 
            ? 'bg-green-100 text-green-700' 
            : 'bg-red-100 text-red-700'
        }`}>
          {message}
        </div>
      )}
    </form>
  );
};

export default NewsletterSubscription;
*/

// Example 4: Unsubscribe function
async function unsubscribeFromNewsletter(email) {
  try {
    const response = await fetch('http://localhost:5000/api/subscriptions/unsubscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email })
    });

    const data = await response.json();
    
    if (data.success) {
      alert('You have been successfully unsubscribed from our newsletter.');
    } else {
      alert('Unsubscribe failed: ' + data.message);
    }
  } catch (error) {
    alert('Network error. Please try again later.');
  }
}

// Example 5: Admin functions (require authentication)
async function getAllSubscriptions(token) {
  try {
    const response = await fetch('http://localhost:5000/api/subscriptions/admin/all', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      }
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch subscriptions:', error);
    return { success: false, error: error.message };
  }
}

async function getSubscriptionStats(token) {
  try {
    const response = await fetch('http://localhost:5000/api/subscriptions/admin/stats', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      }
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch subscription stats:', error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  subscribeToNewsletter,
  subscribeWithLoading,
  unsubscribeFromNewsletter,
  getAllSubscriptions,
  getSubscriptionStats
};
