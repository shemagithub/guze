import { API_BASE_URL } from '~config/api';
import { parseApiResponse } from '~utils/apiClient';

// Create user with profile picture
export const createUser = async (userData) => {
  try {
    const formData = new FormData();
    
    // Add user data to form data
    formData.append('name', userData.name);
    formData.append('email', userData.email);
    formData.append('phone', userData.phone);
    formData.append('password', userData.password);
    formData.append('role', userData.role || 'user');
    formData.append('status', userData.status || 'active');
    
    // Add profile picture if provided
    if (userData.profilePicture) {
      formData.append('profileImage', userData.profilePicture);
    }

    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 409 && data.needsVerification) {
        const err = new Error(
          data.error ||
            'An account with this email already exists but is not verified. Continue to verification.'
        );
        err.needsVerification = true;
        err.email = data.email || userData.email;
        throw err;
      }
      throw new Error(data.error || 'Failed to create user');
    }

    return data;
  } catch (error) {
    console.error('Error creating user:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Login user
export const loginUser = async (email, password) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: String(email || '').trim().toLowerCase(), password }),
    });

    const data = await parseApiResponse(response);

    if (!response.ok) {
      if (response.status === 401 && data.needsVerification) {
        const err = new Error(data.error || 'Please verify your email before logging in.');
        err.needsVerification = true;
        err.email = data.email || email;
        throw err;
      }
      throw new Error(data.error || 'Login failed');
    }

    return data;
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Send verification code
export const sendVerificationCode = async (email) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await parseApiResponse(response);

    if (!response.ok) {
      throw new Error(data.error || 'Failed to send verification code');
    }

    return data;
  } catch (error) {
    console.error('Error sending verification code:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Verify code
export const verifyCode = async (email, code) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, verificationCode: code }),
    });

    const data = await parseApiResponse(response);

    if (!response.ok) {
      throw new Error(data.error || 'Verification failed');
    }

    return data;
  } catch (error) {
    console.error('Error verifying code:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Get user profile (requires authentication)
export const getUserProfile = async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('No authentication token found');
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/verify`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }

  const data = await parseApiResponse(response);

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    throw new Error(data.error || 'Failed to get user profile');
  }

  return data;
};

// Update user profile
export const updateUserProfile = async (userData) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const formData = new FormData();
    
    // Add user data to form data
    if (userData.name) formData.append('name', userData.name);
    if (userData.email) formData.append('email', userData.email);
    if (userData.phone) formData.append('phone', userData.phone);
    if (userData.password) formData.append('password', userData.password);
    if (userData.role) formData.append('role', userData.role);
    if (userData.status) formData.append('status', userData.status);
    
    // Add profile picture if provided
    if (userData.profilePicture) {
      formData.append('profileImage', userData.profilePicture);
    }

    const response = await fetch(`${API_BASE_URL}/users/${userData.id}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to update user profile');
    }

    return data;
  } catch (error) {
    console.error('Error updating user profile:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Change password
export const changePassword = async (currentPassword, newPassword) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found');
    }

    console.log('Frontend sending change password request:', {
      hasToken: !!token,
      tokenPreview: token ? `${token.substring(0, 20)}...` : 'none',
      currentPassword: currentPassword ? '***' : 'missing',
      newPassword: newPassword ? '***' : 'missing'
    });

    const response = await fetch(`${API_BASE_URL}/users/change-password`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to change password');
    }

    return data;
  } catch (error) {
    console.error('Error changing password:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Delete account
export const deleteAccount = async () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found');
    }

    console.log('Frontend sending delete account request:', {
      hasToken: !!token,
      tokenPreview: token ? `${token.substring(0, 20)}...` : 'none'
    });

    const response = await fetch(`${API_BASE_URL}/users/account`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete account');
    }

    return data;
  } catch (error) {
    console.error('Error deleting account:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// List addresses
export const listAddresses = async () => {
  try {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('No authentication token found');

    const response = await fetch(`${API_BASE_URL}/addresses`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to load addresses');
    return data;
  } catch (error) {
    console.error('Error listing addresses:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Create address
export const createAddress = async (address) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('No authentication token found');

    const response = await fetch(`${API_BASE_URL}/addresses`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(address)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to create address');
    return data;
  } catch (error) {
    console.error('Error creating address:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Update address
export const updateAddress = async (id, updates) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('No authentication token found');

    const response = await fetch(`${API_BASE_URL}/addresses/${id}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to update address');
    return data;
  } catch (error) {
    console.error('Error updating address:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Delete address
export const removeAddress = async (id) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('No authentication token found');

    const response = await fetch(`${API_BASE_URL}/addresses/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Failed to delete address');
    return data;
  } catch (error) {
    console.error('Error deleting address:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Request password reset
export const requestPasswordReset = async (email) => {
  try {
    console.log('Frontend requesting password reset for:', email);

    const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    console.log('Backend password reset response:', { 
      status: response.status,
      ok: response.ok,
      data: data
    });

    if (!response.ok) {
      throw new Error(data.error || 'Failed to send password reset email');
    }

    return data;
  } catch (error) {
    console.error('Error requesting password reset:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Reset password with verification code
export const resetPassword = async (email, code, newPassword) => {
  try {
    console.log('Frontend resetting password with code:', {
      hasEmail: !!email,
      hasCode: !!code,
      codePreview: code ? `${code.substring(0, 2)}****` : 'none',
      hasPassword: !!newPassword
    });

    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, code, newPassword }),
    });

    const data = await response.json();

    console.log('Backend reset password response:', { 
      status: response.status,
      ok: response.ok,
      data: data
    });

    if (!response.ok) {
      throw new Error(data.error || 'Failed to reset password');
    }

    return data;
  } catch (error) {
    console.error('Error resetting password:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};

// Verify password reset verification code
export const verifyPasswordResetToken = async (email, code) => {
  try {
    console.log('Frontend verifying password reset code:', {
      hasEmail: !!email,
      hasCode: !!code,
      codePreview: code ? `${code.substring(0, 2)}****` : 'none'
    });

    const response = await fetch(`${API_BASE_URL}/auth/verify-reset-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, code }),
    });

    const data = await response.json();

    console.log('Backend verify reset code response:', { 
      status: response.status,
      ok: response.ok,
      data: data
    });

    if (!response.ok) {
      throw new Error(data.error || 'Invalid or expired verification code');
    }

    return data;
  } catch (error) {
    console.error('Error verifying reset code:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
};
